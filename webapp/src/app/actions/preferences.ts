'use server';

import {
  getCurrentUser,
  updatePreferences,
  type Preferences,
  type PreferencesPatch,
} from '@journey/backend';

import { attempt } from '@/lib/attempt';

export async function updatePreferencesAction(
  patch: PreferencesPatch,
): Promise<{ ok: true; preferences: Preferences } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  const result = await attempt(() => updatePreferences(user, patch), 'Couldn’t save that setting.');
  return result.ok ? { ok: true, preferences: result.value } : result;
}
