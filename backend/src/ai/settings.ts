import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '../db';
import { settings } from '../db/schema';
import type { OwnerId } from '../users/owner';
import { parseInput } from '../validation';
import { providerIdSchema, toProviderId, type ProviderId } from './provider-id';

export interface AiSettings {
  enabled: boolean;
  provider: ProviderId | null;
  model: string | null;
  consentProvider: ProviderId | null;
  consentedAt: string | null;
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

export const aiSettingsPatchSchema = z
  .object({
    enabled: z.boolean(),
    provider: providerIdSchema.nullable(),
    model: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .transform((model) => model || null),
    monthlyTokenCap: z.number().int().min(1_000).max(1_000_000_000).nullable(),
  })
  .partial()
  .strict();
export type AiSettingsPatch = z.input<typeof aiSettingsPatchSchema>;

export async function getAiSettings(owner: OwnerId): Promise<AiSettings> {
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
    provider: toProviderId(row.provider),
    model: row.model,
    consentProvider: toProviderId(row.consentProvider),
    consentedAt: row.consentedAt?.toISOString() ?? null,
    monthlyTokenCap: row.monthlyTokenCap,
  };
}

type SettingsColumns = Partial<Omit<typeof settings.$inferInsert, 'userId'>>;

async function upsertSettings(owner: OwnerId, values: SettingsColumns): Promise<void> {
  await getDb()
    .insert(settings)
    .values({ userId: owner.id, ...values })
    .onConflictDoUpdate({ target: settings.userId, set: values });
}

export async function updateAiSettings(owner: OwnerId, patch: unknown): Promise<AiSettings> {
  const changes = parseInput(aiSettingsPatchSchema, patch);
  const current = await getAiSettings(owner);

  const values: SettingsColumns = {};
  if (changes.enabled !== undefined) values.aiEnabled = changes.enabled;
  if (changes.provider !== undefined) values.aiProvider = changes.provider;
  if (changes.monthlyTokenCap !== undefined) values.monthlyTokenCap = changes.monthlyTokenCap;

  const switchesProvider = changes.provider !== undefined && changes.provider !== current.provider;
  if (changes.model !== undefined) values.aiModel = changes.model;
  else if (switchesProvider) values.aiModel = null;

  if (Object.keys(values).length > 0) await upsertSettings(owner, values);
  return getAiSettings(owner);
}

export async function recordCloudConsent(owner: OwnerId, provider: ProviderId): Promise<void> {
  await upsertSettings(owner, {
    cloudAiConsentProvider: provider,
    cloudAiConsentedAt: new Date(),
  });
}
