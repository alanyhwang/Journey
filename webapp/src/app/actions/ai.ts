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

/*
 * Server actions for AI reframing (plan §5). The streamed reflection (step 4) is a route
 * handler (/api/ai/reflect); everything else is a plain request/response action here.
 */

/** Step 5: two or three kinder alternatives (or a plain-text fallback / crisis resources). */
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

/** The writer agrees to send entry text to this cloud provider (plan §5.6). */
export async function giveCloudConsentAction(provider: ProviderId): Promise<{ ok: true }> {
  const user = await getCurrentUser();
  await recordCloudConsent(user, provider);
  refresh();
  return { ok: true };
}
