'use server';

import {
  getCurrentUser,
  recordCloudConsent,
  suggestReframes,
  testAiConnection,
  updateAiSettings,
  type AiSettingsPatch,
  type ConnectionCheck,
  type ProviderId,
  type SuggestionResult,
} from '@journey/backend';
import { refresh } from 'next/cache';

import { attempt } from '@/lib/attempt';

export async function suggestReframesAction(input: unknown): Promise<SuggestionResult> {
  const user = await getCurrentUser();
  return suggestReframes(user, input);
}

export async function testConnectionAction(provider?: ProviderId): Promise<ConnectionCheck> {
  const user = await getCurrentUser();
  try {
    return await testAiConnection(user, provider);
  } catch (error) {
    console.error('Connection test failed:', (error as Error).name);
    return { ok: false, message: 'The connection test failed unexpectedly.', models: [] };
  }
}

export async function updateAiSettingsAction(
  patch: AiSettingsPatch,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  const result = await attempt(() => updateAiSettings(user, patch), 'Couldn’t save that setting.');
  if (!result.ok) return result;
  refresh();
  return { ok: true };
}

export async function giveCloudConsentAction(provider: ProviderId): Promise<{ ok: true }> {
  const user = await getCurrentUser();
  await recordCloudConsent(user, provider);
  refresh();
  return { ok: true };
}
