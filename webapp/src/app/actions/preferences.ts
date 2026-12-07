'use server';

import {
  getCurrentUser,
  isJournalError,
  updatePreferences,
  type Preferences,
  type PreferencesPatch,
} from '@journey/backend';

/** Saves comfort preferences (sound, motion). Returns the stored set, or an error message. */
export async function updatePreferencesAction(
  patch: PreferencesPatch,
): Promise<{ ok: true; preferences: Preferences } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  try {
    return { ok: true, preferences: await updatePreferences(user, patch) };
  } catch (error) {
    if (isJournalError(error)) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: 'Couldn’t save that setting.' };
  }
}
