import { count, eq } from 'drizzle-orm';

import { getDb, type DbExecutor } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { restoreDecorations, snapshotDecorations } from '../decorations/records';
import type { DecorationRecord } from '../decorations/validation';
import type { Owner } from '../users/owner';
import { parseInput } from '../validation';
import { findOwnedEntry, getOrCreateDay, loadEntryView } from './entry-records';
import { columnsFromSnapshot, toReframeView } from './reframe-details';
import { setEntryTags, tagsOfEntry } from './tags';
import type { EntryView } from './types';
import { deletedEntrySchema, type DeletedEntry } from './validation';
import { assertWritableDate } from './writable-date';

async function removeDayIfEmpty(tx: DbExecutor, dayId: string): Promise<DecorationRecord[]> {
  const [remaining] = await tx
    .select({ entries: count() })
    .from(entries)
    .where(eq(entries.journalDayId, dayId));
  if (remaining && remaining.entries > 0) return [];

  const removedDecorations = await snapshotDecorations(tx, dayId);
  await tx.delete(journalDays).where(eq(journalDays.id, dayId));
  return removedDecorations;
}

export async function deleteEntry(owner: Owner, entryId: string): Promise<DeletedEntry> {
  return getDb().transaction(async (tx) => {
    const { entry, reframe, date } = await findOwnedEntry(tx, owner, entryId);
    const tags = await tagsOfEntry(tx, entry.id);
    await tx.delete(entries).where(eq(entries.id, entry.id));
    const decorations = await removeDayIfEmpty(tx, entry.journalDayId);
    return {
      id: entry.id,
      date,
      type: entry.type,
      body: entry.body,
      moodRating: entry.moodRating,
      position: entry.position,
      createdAt: entry.createdAt.toISOString(),
      reframe: reframe ? toReframeView(reframe) : null,
      tags,
      decorations,
    };
  });
}

export async function restoreEntry(owner: Owner, snapshot: unknown): Promise<EntryView> {
  const deleted = parseInput(deletedEntrySchema, snapshot);
  assertWritableDate(deleted.date, owner.timezone);
  return getDb().transaction(async (tx) => {
    const journalDayId = await getOrCreateDay(tx, owner, deleted.date);
    const inserted = await tx
      .insert(entries)
      .values({
        id: deleted.id,
        journalDayId,
        type: deleted.type,
        body: deleted.body,
        moodRating: deleted.type === 'gratitude' ? deleted.moodRating : null,
        position: deleted.position,
        createdAt: new Date(deleted.createdAt),
      })
      .onConflictDoNothing({ target: entries.id })
      .returning({ id: entries.id });

    const alreadyExisted = inserted.length === 0;
    if (alreadyExisted) {
      await findOwnedEntry(tx, owner, deleted.id);
      return loadEntryView(tx, deleted.id);
    }

    if (deleted.type === 'reframe') {
      await tx
        .insert(reframeDetails)
        .values({ entryId: deleted.id, ...columnsFromSnapshot(deleted.reframe) });
    }
    await setEntryTags(tx, owner, deleted.id, deleted.tags);
    await restoreDecorations(tx, journalDayId, deleted.decorations);
    return loadEntryView(tx, deleted.id);
  });
}
