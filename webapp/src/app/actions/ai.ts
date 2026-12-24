'use server';

import {
  getCurrentUser,
  isJournalError,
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
  try {
    await updateAiSettings(user, patch);
  } catch (error) {
    if (isJournalError(error)) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: 'Couldn’t save that setting.' };
  }
  refresh();
  return { ok: true };
}

export async function giveCloudConsentAction(provider: ProviderId): Promise<{ ok: true }> {
  const user = await getCurrentUser();
  await recordCloudConsent(user, provider);
  refresh();
  return { ok: true };
}
