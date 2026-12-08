import { z } from 'zod';

import type { User } from '../db/schema';
import { getEnv } from '../env';
import { EMOTIONS, MAX_EMOTIONS, MAX_TEXT } from '../journal/constants';
import { JournalError } from '../journal/errors';
import { assertRecapMonth, monthEntries, saveRecapSummary } from '../journal/recap';
import { moodSchema } from '../journal/validation';
import { todayIn } from '../dates';
import { PROVIDER_IDS, providerConfigs, type ProviderConfig } from './config';
import {
  reflectionMessages,
  SUGGESTION_JSON_INSTRUCTION,
  suggestionMessages,
  SUMMARY_SYSTEM_PROMPT,
  summaryMessages,
  SYSTEM_PROMPT,
} from './prompts';
import { createProvider } from './provider';
import { checkSafety, crisisResources, type CrisisKind, type CrisisResource } from './safety';
import { getAiSettings, type AiSettings } from './settings';
import { generateJson } from './structured';
import { THINKING_TRAP_IDS, isThinkingTrapId, type ThinkingTrapId } from './thinking-traps';
import {
  AiError,
  type AiErrorCode,
  type ConnectionCheck,
  type LLMProvider,
  type ProviderId,
  type Usage,
} from './types';
import { getMonthUsage, recordUsage, type MonthUsage } from './usage';

type AiOwner = Pick<User, 'id' | 'timezone'>;

// ── status ───────────────────────────────────────────────────────────────────

export interface AiProviderOption {
  id: ProviderId;
  label: string;
  configured: boolean;
  /** What to add to .env, when not configured. */
  missing: string | null;
  isLocal: boolean;
  defaultModel: string | null;
}

/** Everything the UI needs to know about AI, without secrets (plan §5.4). */
export interface AiStatus {
  /** AI can be used right now (switch on, provider configured, consent given, under cap). */
  ready: boolean;
  /** Why not, in a friendly sentence (null when ready). */
  reason: string | null;
  reasonCode: AiErrorCode | null;
  /** The user's switch. */
  enabled: boolean;
  provider: ProviderId | null;
  providerLabel: string | null;
  /** Following LLM_PROVIDER in .env rather than a choice made in settings. */
  followingEnv: boolean;
  envProvider: ProviderId | 'off';
  /** Configured model; null for a local server = whatever it serves first. */
  model: string | null;
  isLocal: boolean;
  needsConsent: boolean;
  usage: MonthUsage;
  monthlyTokenCap: number | null;
  providers: AiProviderOption[];
}

interface Resolved {
  settings: AiSettings;
  config: ProviderConfig | null;
  model: string | null;
  status: AiStatus;
}

async function resolve(owner: AiOwner): Promise<Resolved> {
  const env = getEnv();
  const configs = providerConfigs(env);
  const [settings, usage] = await Promise.all([getAiSettings(owner), getMonthUsage(owner)]);
  const envProvider = env.LLM_PROVIDER;
  const providerId = settings.provider ?? (envProvider === 'off' ? null : envProvider);
  const config = providerId ? configs[providerId] : null;
  const model = settings.model ?? config?.model ?? null;
  const isLocal = config?.isLocal ?? false;
  const needsConsent = Boolean(config && !isLocal && settings.consentProvider !== config.id);
  const capReached =
    !isLocal &&
    settings.monthlyTokenCap !== null &&
    usage.inputTokens + usage.outputTokens >= settings.monthlyTokenCap;

  let reasonCode: AiErrorCode | null = null;
  let reason: string | null = null;
  if (!settings.enabled) {
    reasonCode = 'off';
    reason = 'AI is switched off in settings.';
  } else if (!config) {
    reasonCode = 'off';
    reason = 'No AI provider is set up (LLM_PROVIDER in .env is “off”).';
  } else if (!config.configured) {
    reasonCode = 'not_configured';
    reason = `${config.label} isn’t set up yet: ${config.missing}.`;
  } else if (needsConsent) {
    reasonCode = 'needs_consent';
    reason = `Your consent is needed before entries are sent to ${config.label}.`;
  } else if (capReached) {
    reasonCode = 'cap_reached';
    reason = 'This month’s AI token cap is reached. You can raise it in settings.';
  }

  return {
    settings,
    config,
    model,
    status: {
      ready: reasonCode === null,
      reason,
      reasonCode,
      enabled: settings.enabled,
      provider: config?.id ?? null,
      providerLabel: config?.label ?? null,
      followingEnv: settings.provider === null,
      envProvider,
      model,
      isLocal,
      needsConsent,
      usage,
      monthlyTokenCap: settings.monthlyTokenCap,
      providers: PROVIDER_IDS.map((id) => ({
        id,
        label: configs[id].label,
        configured: configs[id].configured,
        missing: configs[id].missing,
        isLocal: configs[id].isLocal,
        defaultModel: configs[id].model,
      })),
    },
  };
}

export async function getAiStatus(owner: AiOwner): Promise<AiStatus> {
  return (await resolve(owner)).status;
}

/** The provider to call, or an AiError saying why AI can't be used right now. */
async function readyProvider(owner: AiOwner): Promise<LLMProvider> {
  const { config, model, status } = await resolve(owner);
  if (!status.ready || !config)
    throw new AiError(status.reasonCode ?? 'off', status.reason ?? 'AI is off.');
  return createProvider(config, model);
}

async function track(owner: AiOwner, provider: LLMProvider, usage: Usage | null) {
  // Only cloud tokens cost money; local ones aren't counted.
  if (!provider.isLocal && usage) await recordUsage(owner, provider.id, usage);
}

// ── safety ───────────────────────────────────────────────────────────────────

function configuredResources(): CrisisResource[] | undefined {
  const raw = getEnv().CRISIS_RESOURCES;
  if (!raw) return undefined;
  const schema = z.array(
    z.object({ name: z.string().min(1), contact: z.string().min(1), url: z.url().optional() }),
  );
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export interface CrisisInfo {
  kinds: CrisisKind[];
  resources: CrisisResource[];
}

function crisisFor(owner: AiOwner, kinds: CrisisKind[]): CrisisInfo {
  return { kinds, resources: crisisResources(owner.timezone, kinds, configuredResources()) };
}

/** Crisis resources for the writer's region (always available, AI or not). */
export function getCrisisResources(owner: AiOwner): CrisisResource[] {
  return crisisFor(owner, ['self_harm']).resources;
}

// ── reframing ────────────────────────────────────────────────────────────────

const text = (max = MAX_TEXT) => z.string().trim().max(max);

export const reframeAiInputSchema = z.object({
  situation: text().min(1, 'Write what happened first.'),
  emotions: z.array(z.enum(EMOTIONS)).max(MAX_EMOTIONS).default([]),
  automaticThought: text().default(''),
  moodBefore: moodSchema.default(null),
  /** Journey's reflection from step 4 (sent back for step 5). */
  reflection: text(MAX_TEXT * 2).default(''),
  /** The writer's answer to the reflection's questions. */
  answer: text().default(''),
  /** The writer saw the crisis resources and chose to continue ("I'm safe right now"). */
  acknowledgedSafety: z.boolean().default(false),
});
export type ReframeAiInput = z.input<typeof reframeAiInputSchema>;

function parseInput(input: unknown) {
  const parsed = reframeAiInputSchema.safeParse(input);
  if (!parsed.success) throw JournalError.fromZod(parsed.error);
  return parsed.data;
}

const REFUSED =
  'Journey couldn’t help with this one. You can still write your own kinder thought below.';

export type ReflectEvent =
  | { type: 'start'; provider: ProviderId; model: string; isLocal: boolean }
  | { type: 'text'; text: string }
  | { type: 'done'; text: string; refused: boolean; message: string | null }
  | ({ type: 'crisis' } & CrisisInfo)
  | { type: 'error'; code: AiErrorCode | 'invalid'; message: string };

/**
 * Step 4 (plan §5.2): a short, streamed reflection — validation, possible thinking traps,
 * one or two Socratic questions. The crisis check runs first and never reaches the model.
 */
export async function reflectOnMoment(
  owner: AiOwner,
  input: unknown,
  emit: (event: ReflectEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let data;
  try {
    data = parseInput(input);
  } catch (error) {
    emit({ type: 'error', code: 'invalid', message: (error as Error).message });
    return;
  }

  const safety = checkSafety(data.situation, data.automaticThought, data.answer);
  if (safety.flagged && !data.acknowledgedSafety) {
    emit({ type: 'crisis', ...crisisFor(owner, safety.kinds) });
    return;
  }

  try {
    const provider = await readyProvider(owner);
    emit({
      type: 'start',
      provider: provider.id,
      model: await provider.model(),
      isLocal: provider.isLocal,
    });
    const reply = await provider.streamChat(
      { system: SYSTEM_PROMPT, messages: reflectionMessages(data), signal },
      (chunk) => emit({ type: 'text', text: chunk }),
    );
    await track(owner, provider, reply.usage);
    emit({
      type: 'done',
      text: reply.text,
      refused: reply.refused,
      message: reply.refused ? REFUSED : null,
    });
  } catch (error) {
    if (error instanceof AiError) emit({ type: 'error', code: error.code, message: error.message });
    else if (signal?.aborted) return;
    else {
      console.error('AI reflection failed:', (error as Error).name); // never log journal text
      emit({ type: 'error', code: 'failed', message: 'Something went wrong talking to the AI.' });
    }
  }
}

const suggestionsSchema = z.strictObject({
  traps: z.array(z.enum(THINKING_TRAP_IDS)),
  reframes: z.array(z.string()),
});
const lenientSuggestionsSchema = z.object({
  traps: z
    .array(z.string())
    .default([])
    .transform((ids) => ids.filter(isThinkingTrapId)),
  reframes: z.array(z.string()),
});

export type SuggestionResult =
  | {
      status: 'ok';
      traps: ThinkingTrapId[];
      reframes: string[];
      provider: ProviderId;
      model: string;
    }
  /** The reply didn't come back in the expected shape: show it as plain text. */
  | { status: 'fallback'; text: string; provider: ProviderId; model: string }
  | ({ status: 'crisis' } & CrisisInfo)
  | { status: 'refused'; message: string }
  | { status: 'error'; code: AiErrorCode | 'invalid'; message: string };

/** Step 5 (plan §5.2): two or three balanced alternatives + which thinking traps were at play. */
export async function suggestReframes(
  owner: AiOwner,
  input: unknown,
  signal?: AbortSignal,
): Promise<SuggestionResult> {
  let data;
  try {
    data = parseInput(input);
  } catch (error) {
    return { status: 'error', code: 'invalid', message: (error as Error).message };
  }
  const safety = checkSafety(data.situation, data.automaticThought, data.answer);
  if (safety.flagged && !data.acknowledgedSafety) {
    return { status: 'crisis', ...crisisFor(owner, safety.kinds) };
  }

  try {
    const provider = await readyProvider(owner);
    const model = await provider.model();
    const reply = await generateJson(
      provider,
      { system: SYSTEM_PROMPT, messages: suggestionMessages(data), signal },
      {
        schema: suggestionsSchema,
        lenient: lenientSuggestionsSchema,
        name: 'reframe_suggestions',
        jsonInstruction: SUGGESTION_JSON_INSTRUCTION,
      },
    );
    await track(owner, provider, reply.usage);
    if (reply.refused) return { status: 'refused', message: REFUSED };

    const reframes = [...new Set((reply.data?.reframes ?? []).map((r) => r.trim()).filter(Boolean))]
      .map((r) => r.slice(0, MAX_TEXT))
      .slice(0, 3);
    if (!reply.data || reframes.length === 0) {
      return { status: 'fallback', text: reply.text.trim(), provider: provider.id, model };
    }
    return {
      status: 'ok',
      traps: [...new Set(reply.data.traps)].slice(0, 4),
      reframes,
      provider: provider.id,
      model,
    };
  } catch (error) {
    if (error instanceof AiError)
      return { status: 'error', code: error.code, message: error.message };
    console.error('AI suggestions failed:', (error as Error).name); // never log journal text
    return { status: 'error', code: 'failed', message: 'Something went wrong talking to the AI.' };
  }
}

// ── monthly recap ────────────────────────────────────────────────────────────

export type SummaryResult =
  | { status: 'ok'; text: string; provider: ProviderId; model: string }
  | { status: 'empty' }
  | { status: 'refused'; message: string }
  | { status: 'error'; code: AiErrorCode | 'invalid'; message: string };

/**
 * The optional AI note for a month (plan §3.9). Generated only when asked, then cached with
 * the number of entries it covered. Sends the month's entries to the chosen provider, so it
 * needs the same AI switch, consent and cap as reframing.
 */
export async function summarizeMonth(
  owner: AiOwner,
  month: string,
  monthTitle: string,
): Promise<SummaryResult> {
  try {
    assertRecapMonth(month, todayIn(owner.timezone));
  } catch (error) {
    return { status: 'error', code: 'invalid', message: (error as Error).message };
  }
  try {
    const rows = await monthEntries(owner, month);
    if (rows.length === 0) return { status: 'empty' };
    const provider = await readyProvider(owner);
    const model = await provider.model();
    const reply = await provider.streamChat(
      {
        system: SUMMARY_SYSTEM_PROMPT,
        messages: summaryMessages(
          monthTitle,
          rows.map((r) => ({ date: r.date, type: r.type, body: r.body, reframe: r.reframe })),
        ),
      },
      () => {},
    );
    await track(owner, provider, reply.usage);
    if (reply.refused) {
      return { status: 'refused', message: 'Journey couldn’t write a note for this month.' };
    }
    const text = reply.text.trim().slice(0, 2000);
    if (!text)
      return { status: 'error', code: 'failed', message: 'The AI sent back an empty note.' };
    await saveRecapSummary(owner, month, {
      text,
      provider: provider.id,
      model,
      entryCount: rows.length,
    });
    return { status: 'ok', text, provider: provider.id, model };
  } catch (error) {
    if (error instanceof AiError)
      return { status: 'error', code: error.code, message: error.message };
    console.error('AI month summary failed:', (error as Error).name); // never log journal text
    return { status: 'error', code: 'failed', message: 'Something went wrong talking to the AI.' };
  }
}

// ── settings helpers ─────────────────────────────────────────────────────────

/** "Test connection" (plan §5.4): no journal text is sent; cloud checks spend no tokens. */
export async function testAiConnection(
  owner: AiOwner,
  providerId?: ProviderId,
): Promise<ConnectionCheck> {
  const { config: current, model: currentModel } = await resolve(owner);
  const configs = providerConfigs(getEnv());
  const config = providerId ? configs[providerId] : current;
  if (!config) return { ok: false, message: 'No AI provider is selected.', models: [] };
  if (!config.configured)
    return { ok: false, message: config.missing ?? 'Not set up.', models: [] };
  const model = config.id === current?.id ? currentModel : config.model;
  return createProvider(config, model).testConnection();
}
