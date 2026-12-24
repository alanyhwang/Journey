import { eq } from 'drizzle-orm';
import type { z } from 'zod';

import type { IsoDate } from '../dates';
import { getDb, type DbExecutor } from '../db';
import { entries, reframeDetails, type EntryRow } from '../db/schema';
import type { Owner } from '../users/owner';
import { parseInput } from '../validation';
import {
  entryNotFound,
  findOwnedEntry,
  getOrCreateDay,
  loadEntryView,
  nextPosition,
} from './entry-records';
import { columnsFromInput } from './reframe-details';
import { setEntryTags, tagsFor } from './tags';
import type { EntryView } from './types';
import {
  gratitudeInputSchema,
  reframeInputSchema,
  type GratitudeInput,
  type ReframeInput,
} from './validation';
import { assertWritableDate } from './writable-date';

async function insertEntry(
  tx: DbExecutor,
  owner: Owner,
  date: IsoDate,
  values: Pick<EntryRow, 'type' | 'body' | 'moodRating'>,
): Promise<string> {
  const journalDayId = await getOrCreateDay(tx, owner, date);
  const position = await nextPosition(tx, journalDayId, values.type);
  const [entry] = await tx
    .insert(entries)
    .values({ ...values, journalDayId, position })
    .returning({ id: entries.id });
  if (!entry) throw new Error('Failed to insert entry');
  return entry.id;
}

async function ownedEntryIdOfType(
  tx: DbExecutor,
  owner: Owner,
  requestedId: string,
  type: EntryRow['type'],
): Promise<string> {
  const { entry } = await findOwnedEntry(tx, owner, requestedId);
  if (entry.type !== type) throw entryNotFound();
  return entry.id;
}

function tagsOfReframe(reframe: z.output<typeof reframeInputSchema>): string[] {
  return tagsFor(reframe.tags, reframe.situation, reframe.automaticThought, reframe.finalReframe);
}

export async function createGratitudeEntry(
  owner: Owner,
  date: string,
  input: GratitudeInput,
): Promise<EntryView> {
  assertWritableDate(date, owner.timezone);
  const gratitude = parseInput(gratitudeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const entryId = await insertEntry(tx, owner, date, {
      type: 'gratitude',
      body: gratitude.body,
      moodRating: gratitude.moodRating,
    });
    await setEntryTags(tx, owner, entryId, tagsFor(gratitude.tags, gratitude.body));
    return loadEntryView(tx, entryId);
  });
}

export async function createReframeEntry(
  owner: Owner,
  date: string,
  input: ReframeInput,
): Promise<EntryView> {
  assertWritableDate(date, owner.timezone);
  const reframe = parseInput(reframeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const entryId = await insertEntry(tx, owner, date, {
      type: 'reframe',
      body: reframe.situation,
      moodRating: null,
    });
    await tx.insert(reframeDetails).values({ entryId, ...columnsFromInput(reframe) });
    await setEntryTags(tx, owner, entryId, tagsOfReframe(reframe));
    return loadEntryView(tx, entryId);
  });
}

export async function updateGratitudeEntry(
  owner: Owner,
  requestedId: string,
  input: GratitudeInput,
): Promise<EntryView> {
  const gratitude = parseInput(gratitudeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const entryId = await ownedEntryIdOfType(tx, owner, requestedId, 'gratitude');
    await tx
      .update(entries)
      .set({ body: gratitude.body, moodRating: gratitude.moodRating })
      .where(eq(entries.id, entryId));
    await setEntryTags(tx, owner, entryId, tagsFor(gratitude.tags, gratitude.body));
    return loadEntryView(tx, entryId);
  });
}

export async function updateReframeEntry(
  owner: Owner,
  requestedId: string,
  input: ReframeInput,
): Promise<EntryView> {
  const reframe = parseInput(reframeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const entryId = await ownedEntryIdOfType(tx, owner, requestedId, 'reframe');
    await tx.update(entries).set({ body: reframe.situation }).where(eq(entries.id, entryId));
    const columns = columnsFromInput(reframe);
    await tx
      .insert(reframeDetails)
      .values({ entryId, ...columns })
      .onConflictDoUpdate({ target: reframeDetails.entryId, set: columns });
    await setEntryTags(tx, owner, entryId, tagsOfReframe(reframe));
    return loadEntryView(tx, entryId);
  });
}
