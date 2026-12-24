'use server';

import {
  createGratitudeEntry,
  createReframeEntry,
  deleteEntry,
  getCurrentUser,
  restoreEntry,
  syncBrowserTimezone,
  updateGratitudeEntry,
  updateReframeEntry,
  type DeletedEntry,
} from '@journey/backend';
import { refresh } from 'next/cache';

import { attempt } from '@/lib/attempt';
import { gratitudeFrom, isLowMood, unvalidatedReframeFrom } from '@/lib/entry-form';

export interface EntryFormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  lowMood?: boolean;
}

export type EntryTarget = { entryId: string } | { date: string };

const GENERIC_ERROR = 'Something went wrong — please try again.';

async function saveAndRefresh(
  save: () => Promise<unknown>,
  lowMood: boolean,
): Promise<EntryFormState> {
  const result = await attempt(save, GENERIC_ERROR);
  if (!result.ok) return result;
  refresh();
  return { ok: true, lowMood };
}

export async function saveGratitudeAction(
  target: EntryTarget,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const user = await getCurrentUser();
  const input = gratitudeFrom(formData);
  return saveAndRefresh(
    () =>
      'entryId' in target
        ? updateGratitudeEntry(user, target.entryId, input)
        : createGratitudeEntry(user, target.date, input),
    isLowMood(input.moodRating),
  );
}

export async function saveReframeAction(
  target: EntryTarget,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const user = await getCurrentUser();
  const input = unvalidatedReframeFrom(formData);
  return saveAndRefresh(
    () =>
      'entryId' in target
        ? updateReframeEntry(user, target.entryId, input)
        : createReframeEntry(user, target.date, input),
    isLowMood(input.moodAfter ?? input.moodBefore),
  );
}

export async function deleteEntryAction(
  entryId: string,
): Promise<{ ok: true; snapshot: DeletedEntry } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  const result = await attempt(() => deleteEntry(user, entryId), GENERIC_ERROR);
  if (!result.ok) return result;
  refresh();
  return { ok: true, snapshot: result.value };
}

export async function restoreEntryAction(snapshot: DeletedEntry): Promise<EntryFormState> {
  const user = await getCurrentUser();
  return saveAndRefresh(() => restoreEntry(user, snapshot), false);
}

export async function syncTimezoneAction(browserTimezone: string): Promise<boolean> {
  const user = await getCurrentUser();
  const changed = await syncBrowserTimezone(user, browserTimezone);
  if (changed) refresh();
  return changed;
}
