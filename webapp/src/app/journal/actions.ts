'use server';

import {
  createGratitudeEntry,
  createReframeEntry,
  deleteEntry,
  getCurrentUser,
  isJournalError,
  restoreEntry,
  syncBrowserTimezone,
  updateGratitudeEntry,
  updateReframeEntry,
  type DeletedEntry,
  type ReframeInput,
} from '@journey/backend';
import { refresh } from 'next/cache';

/*
 * Server actions for the journal (thin: parse the form → call @journey/backend → refresh).
 * Actions are reachable by direct POST, so every one resolves the owner itself and the
 * backend scopes every query to that owner.
 */

export interface ActionState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Changes on every successful save so forms can react (close, reset…). */
  savedAt?: number;
}

export type EntryTarget = { entryId: string } | { date: string };

const GENERIC_ERROR = 'Something went wrong — please try again.';

function moodFrom(formData: FormData, key: string): number | null {
  const raw = formData.get(key);
  if (raw === null || raw === '') return null;
  return Number(raw);
}

function text(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === 'string' ? raw : '';
}

async function run(mutation: () => Promise<unknown>): Promise<ActionState> {
  try {
    await mutation();
  } catch (error) {
    if (isJournalError(error)) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    console.error(error);
    return { ok: false, error: GENERIC_ERROR };
  }
  refresh();
  return { ok: true, savedAt: Date.now() };
}

export async function saveGratitudeAction(
  target: EntryTarget,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  const input = { body: text(formData, 'body'), moodRating: moodFrom(formData, 'moodRating') };
  return run(() =>
    'entryId' in target
      ? updateGratitudeEntry(user, target.entryId, input)
      : createGratitudeEntry(user, target.date, input),
  );
}

export async function saveReframeAction(
  target: EntryTarget,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  const input = {
    situation: text(formData, 'situation'),
    // Unknown chip values are rejected by the backend's schema; the cast only satisfies TS.
    emotions: formData
      .getAll('emotions')
      .filter((v): v is string => typeof v === 'string') as ReframeInput['emotions'],
    automaticThought: text(formData, 'automaticThought'),
    finalReframe: text(formData, 'finalReframe'),
    moodBefore: moodFrom(formData, 'moodBefore'),
    moodAfter: moodFrom(formData, 'moodAfter'),
  };
  return run(() =>
    'entryId' in target
      ? updateReframeEntry(user, target.entryId, input)
      : createReframeEntry(user, target.date, input),
  );
}

export async function deleteEntryAction(
  entryId: string,
): Promise<{ ok: true; snapshot: DeletedEntry } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  try {
    const snapshot = await deleteEntry(user, entryId);
    refresh();
    return { ok: true, snapshot };
  } catch (error) {
    if (isJournalError(error)) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function restoreEntryAction(snapshot: DeletedEntry): Promise<ActionState> {
  const user = await getCurrentUser();
  return run(() => restoreEntry(user, snapshot));
}

/** Keeps "today" right for the user: follows the browser timezone until set by hand. */
export async function syncTimezoneAction(browserTimezone: string): Promise<boolean> {
  const user = await getCurrentUser();
  const changed = await syncBrowserTimezone(user, browserTimezone);
  if (changed) refresh();
  return changed;
}
