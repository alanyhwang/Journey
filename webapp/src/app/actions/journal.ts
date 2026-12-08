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
  /** The entry was saved with a low mood (0–2 flowers): the desk offers the sunshine jar. */
  lowMood?: boolean;
}

export type EntryTarget = { entryId: string } | { date: string };

const GENERIC_ERROR = 'Something went wrong — please try again.';

function moodFrom(formData: FormData, key: string): number | null {
  const raw = formData.get(key);
  if (raw === null || raw === '') return null;
  return Number(raw);
}

/** All string values of a repeated field (chips). */
const list = (formData: FormData, key: string) =>
  formData.getAll(key).filter((v): v is string => typeof v === 'string');

const isLow = (mood: number | null) => mood !== null && mood <= 2;

function text(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === 'string' ? raw : '';
}

/** The reflection conversation, sent as JSON in a hidden field (null when there was none). */
function transcriptFrom(formData: FormData): ReframeInput['aiTranscript'] {
  const raw = text(formData, 'aiTranscript');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ReframeInput['aiTranscript'];
  } catch {
    return null;
  }
}

async function run(mutation: () => Promise<unknown>, lowMood = false): Promise<ActionState> {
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
  return { ok: true, savedAt: Date.now(), lowMood };
}

export async function saveGratitudeAction(
  target: EntryTarget,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  const input = {
    body: text(formData, 'body'),
    moodRating: moodFrom(formData, 'moodRating'),
    tags: list(formData, 'tags'),
  };
  return run(
    () =>
      'entryId' in target
        ? updateGratitudeEntry(user, target.entryId, input)
        : createGratitudeEntry(user, target.date, input),
    isLow(input.moodRating),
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
    // Phase 5: what the AI helped with (validated by the backend; casts only satisfy TS).
    thinkingTraps: formData
      .getAll('thinkingTraps')
      .filter((v): v is string => typeof v === 'string') as ReframeInput['thinkingTraps'],
    aiProvider: (text(formData, 'aiProvider') || null) as ReframeInput['aiProvider'],
    aiModel: text(formData, 'aiModel') || null,
    aiTranscript: transcriptFrom(formData),
    tags: list(formData, 'tags'),
  };
  return run(
    () =>
      'entryId' in target
        ? updateReframeEntry(user, target.entryId, input)
        : createReframeEntry(user, target.date, input),
    isLow(input.moodAfter ?? input.moodBefore),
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
