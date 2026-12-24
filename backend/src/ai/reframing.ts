import { z } from 'zod';

import { JournalError } from '../errors';
import { EMOTIONS, MAX_EMOTIONS, MAX_TEXT } from '../journal/constants';
import { moodSchema } from '../journal/validation';
import type { Owner } from '../users/owner';
import { crisisInfoFor, type CrisisInfo } from './crisis';
import { toAiFailure } from './failure';
import {
  reflectionMessages,
  SUGGESTION_JSON_INSTRUCTION,
  suggestionMessages,
  SYSTEM_PROMPT,
} from './prompts';
import type { ProviderId } from './provider-id';
import { checkSafety } from './safety';
import { recordCloudUsage, requireReadyProvider } from './status';
import { generateJson } from './structured';
import { isThinkingTrapId, THINKING_TRAP_IDS, type ThinkingTrapId } from './thinking-traps';
import { isAiError, type AiErrorCode } from './types';

const MAX_SUGGESTED_REFRAMES = 3;
const MAX_SUGGESTED_TRAPS = 4;

const REFUSED_MESSAGE =
  'Journey couldn’t help with this one. You can still write your own kinder thought below.';

const trimmedText = (max = MAX_TEXT) => z.string().trim().max(max);

export const reframeAiInputSchema = z.object({
  situation: trimmedText().min(1, 'Write what happened first.'),
  emotions: z.array(z.enum(EMOTIONS)).max(MAX_EMOTIONS).default([]),
  automaticThought: trimmedText().default(''),
  moodBefore: moodSchema.default(null),
  reflection: trimmedText(MAX_TEXT * 2).default(''),
  answer: trimmedText().default(''),
  acknowledgedSafety: z.boolean().default(false),
});

export type ReflectEvent =
  | { type: 'start'; provider: ProviderId; model: string; isLocal: boolean }
  | { type: 'text'; text: string }
  | { type: 'done'; text: string; refused: boolean; message: string | null }
  | ({ type: 'crisis' } & CrisisInfo)
  | { type: 'error'; code: AiErrorCode | 'invalid'; message: string };

export type SuggestionResult =
  | {
      status: 'ok';
      traps: ThinkingTrapId[];
      reframes: string[];
      provider: ProviderId;
      model: string;
    }
  | { status: 'fallback'; text: string; provider: ProviderId; model: string }
  | ({ status: 'crisis' } & CrisisInfo)
  | { status: 'refused'; message: string }
  | { status: 'error'; code: AiErrorCode | 'invalid'; message: string };

type ScreenedInput =
  | { outcome: 'safe'; moment: z.output<typeof reframeAiInputSchema> }
  | { outcome: 'invalid'; message: string }
  | { outcome: 'crisis'; crisis: CrisisInfo };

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

function screenBeforeAi(owner: Owner, input: unknown): ScreenedInput {
  const parsed = reframeAiInputSchema.safeParse(input);
  if (!parsed.success) {
    return { outcome: 'invalid', message: JournalError.fromZod(parsed.error).message };
  }
  const moment = parsed.data;
  const safety = checkSafety(moment.situation, moment.automaticThought, moment.answer);
  if (safety.flagged && !moment.acknowledgedSafety) {
    return { outcome: 'crisis', crisis: crisisInfoFor(owner, safety.kinds) };
  }
  return { outcome: 'safe', moment };
}

export async function reflectOnMoment(
  owner: Owner,
  input: unknown,
  emit: (event: ReflectEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const screened = screenBeforeAi(owner, input);
  if (screened.outcome === 'invalid') {
    emit({ type: 'error', code: 'invalid', message: screened.message });
    return;
  }
  if (screened.outcome === 'crisis') {
    emit({ type: 'crisis', ...screened.crisis });
    return;
  }

  try {
    const provider = await requireReadyProvider(owner);
    emit({
      type: 'start',
      provider: provider.id,
      model: await provider.model(),
      isLocal: provider.isLocal,
    });
    const reply = await provider.streamChat(
      { system: SYSTEM_PROMPT, messages: reflectionMessages(screened.moment), signal },
      (chunk) => emit({ type: 'text', text: chunk }),
    );
    await recordCloudUsage(owner, provider, reply.usage);
    emit({
      type: 'done',
      text: reply.text,
      refused: reply.refused,
      message: reply.refused ? REFUSED_MESSAGE : null,
    });
  } catch (error) {
    const cancelledByWriter = signal?.aborted && !isAiError(error);
    if (cancelledByWriter) return;
    emit({ type: 'error', ...toAiFailure(error, 'AI reflection') });
  }
}

function distinctReframes(reframes: string[]): string[] {
  const nonBlank = reframes.map((reframe) => reframe.trim()).filter(Boolean);
  return [...new Set(nonBlank)]
    .map((reframe) => reframe.slice(0, MAX_TEXT))
    .slice(0, MAX_SUGGESTED_REFRAMES);
}

export async function suggestReframes(
  owner: Owner,
  input: unknown,
  signal?: AbortSignal,
): Promise<SuggestionResult> {
  const screened = screenBeforeAi(owner, input);
  if (screened.outcome === 'invalid') {
    return { status: 'error', code: 'invalid', message: screened.message };
  }
  if (screened.outcome === 'crisis') return { status: 'crisis', ...screened.crisis };

  try {
    const provider = await requireReadyProvider(owner);
    const model = await provider.model();
    const reply = await generateJson(
      provider,
      { system: SYSTEM_PROMPT, messages: suggestionMessages(screened.moment), signal },
      {
        schema: suggestionsSchema,
        lenient: lenientSuggestionsSchema,
        name: 'reframe_suggestions',
        jsonInstruction: SUGGESTION_JSON_INSTRUCTION,
      },
    );
    await recordCloudUsage(owner, provider, reply.usage);
    if (reply.refused) return { status: 'refused', message: REFUSED_MESSAGE };

    const reframes = distinctReframes(reply.data?.reframes ?? []);
    if (!reply.data || reframes.length === 0) {
      return { status: 'fallback', text: reply.text.trim(), provider: provider.id, model };
    }
    return {
      status: 'ok',
      traps: [...new Set(reply.data.traps)].slice(0, MAX_SUGGESTED_TRAPS),
      reframes,
      provider: provider.id,
      model,
    };
  } catch (error) {
    return { status: 'error', ...toAiFailure(error, 'AI suggestions') };
  }
}
