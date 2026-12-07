import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '../db';
import { settings, type User } from '../db/schema';
import { JournalError } from '../journal/errors';
import type { ProviderId } from './types';

type Owner = Pick<User, 'id'>;

/** The user's AI choices (plan §3.13, §5.4). Keys never live here — only in .env. */
export interface AiSettings {
  /** The user's on/off switch. */
  enabled: boolean;
  /** null = follow LLM_PROVIDER in .env. */
  provider: ProviderId | null;
  /** null = the provider's default model from .env. */
  model: string | null;
  /** Consent to send entry text to a cloud provider (plan §5.6), and for which one. */
  consentProvider: ProviderId | null;
  consentedAt: string | null;
  /** Soft monthly cap on cloud tokens; null = no cap. */
  monthlyTokenCap: number | null;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: true,
  provider: null,
  model: null,
  consentProvider: null,
  consentedAt: null,
  monthlyTokenCap: null,
};

const providerSchema = z.enum(['local', 'anthropic', 'openai']);

export const aiSettingsPatchSchema = z
  .object({
    enabled: z.boolean(),
    provider: providerSchema.nullable(),
    model: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .transform((v) => (v ? v : null)),
    monthlyTokenCap: z.number().int().min(1_000).max(1_000_000_000).nullable(),
  })
  .partial()
  .strict();
export type AiSettingsPatch = z.input<typeof aiSettingsPatchSchema>;

const asProvider = (v: string | null): ProviderId | null =>
  v === 'local' || v === 'anthropic' || v === 'openai' ? v : null;

export async function getAiSettings(owner: Owner): Promise<AiSettings> {
  const [row] = await getDb()
    .select({
      enabled: settings.aiEnabled,
      provider: settings.aiProvider,
      model: settings.aiModel,
      consentProvider: settings.cloudAiConsentProvider,
      consentedAt: settings.cloudAiConsentedAt,
      monthlyTokenCap: settings.monthlyTokenCap,
    })
    .from(settings)
    .where(eq(settings.userId, owner.id))
    .limit(1);
  if (!row) return DEFAULT_AI_SETTINGS;
  return {
    enabled: row.enabled,
    provider: asProvider(row.provider),
    model: row.model,
    consentProvider: asProvider(row.consentProvider),
    consentedAt: row.consentedAt?.toISOString() ?? null,
    monthlyTokenCap: row.monthlyTokenCap,
  };
}

/**
 * Updates the AI choices. Switching provider forgets the old provider's model (models
 * don't carry over) unless a model is given in the same patch.
 */
export async function updateAiSettings(owner: Owner, patch: unknown): Promise<AiSettings> {
  const parsed = aiSettingsPatchSchema.safeParse(patch);
  if (!parsed.success) throw JournalError.fromZod(parsed.error);
  const data = parsed.data;
  const current = await getAiSettings(owner);

  const values: Partial<typeof settings.$inferInsert> = {};
  if (data.enabled !== undefined) values.aiEnabled = data.enabled;
  if (data.provider !== undefined) {
    values.aiProvider = data.provider;
    if (data.provider !== current.provider && data.model === undefined) values.aiModel = null;
  }
  if (data.model !== undefined) values.aiModel = data.model;
  if (data.monthlyTokenCap !== undefined) values.monthlyTokenCap = data.monthlyTokenCap;

  if (Object.keys(values).length > 0) {
    await getDb()
      .insert(settings)
      .values({ userId: owner.id, ...values })
      .onConflictDoUpdate({ target: settings.userId, set: values });
  }
  return getAiSettings(owner);
}

/** Records the writer's consent to send entry text to this cloud provider. */
export async function recordCloudConsent(owner: Owner, provider: ProviderId): Promise<void> {
  const values = { cloudAiConsentProvider: provider, cloudAiConsentedAt: new Date() };
  await getDb()
    .insert(settings)
    .values({ userId: owner.id, ...values })
    .onConflictDoUpdate({ target: settings.userId, set: values });
}
