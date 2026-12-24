import { and, eq, sql } from 'drizzle-orm';

import type { IsoDate } from '../dates';
import type { DbExecutor } from '../db';
import {
  entries,
  journalDays,
  reframeDetails,
  type EntryRow,
  type ReframeDetailRow,
} from '../db/schema';
import { JournalError } from '../errors';
import type { Owner } from '../users/owner';
import { isUuid } from '../validation';
import { toReframeView } from './reframe-details';
import { tagsOfEntries, tagsOfEntry } from './tags';
import type { EntryView } from './types';

export interface EntryRecord {
  entry: EntryRow;
  reframe: ReframeDetailRow | null;
}

export function entryNotFound(): JournalError {
  return new JournalError('not_found', 'That entry couldn’t be found.');
}

function toEntryView({ entry, reframe }: EntryRecord, tags: string[]): EntryView {
  return {
    id: entry.id,
    type: entry.type,
    body: entry.body,
    moodRating: entry.moodRating,
    position: entry.position,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    reframe: entry.type === 'reframe' && reframe ? toReframeView(reframe) : null,
    tags,
  };
}

export async function toEntryViews(tx: DbExecutor, records: EntryRecord[]): Promise<EntryView[]> {
  const tagsByEntry = await tagsOfEntries(
    tx,
    records.map(({ entry }) => entry.id),
  );
  return records.map((record) => toEntryView(record, tagsByEntry.get(record.entry.id) ?? []));
}

export async function getOrCreateDay(tx: DbExecutor, owner: Owner, date: IsoDate): Promise<string> {
  const [day] = await tx
    .insert(journalDays)
    .values({ userId: owner.id, date })
    .onConflictDoUpdate({
      target: [journalDays.userId, journalDays.date],
      set: { updatedAt: new Date() },
    })
    .returning({ id: journalDays.id });
  if (!day) throw new Error('Failed to create journal day');
  return day.id;
}

export async function nextPosition(
  tx: DbExecutor,
  dayId: string,
  type: EntryRow['type'],
): Promise<number> {
  const [row] = await tx
    .select({ next: sql<number>`coalesce(max(${entries.position}), -1) + 1` })
    .from(entries)
    .where(and(eq(entries.journalDayId, dayId), eq(entries.type, type)));
  return Number(row?.next ?? 0);
}

export async function findOwnedEntry(tx: DbExecutor, owner: Owner, entryId: string) {
  if (!isUuid(entryId)) throw entryNotFound();
  const [record] = await tx
    .select({ entry: entries, reframe: reframeDetails, date: journalDays.date })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(and(eq(entries.id, entryId), eq(journalDays.userId, owner.id)))
    .limit(1);
  if (!record) throw entryNotFound();
  return record;
}

export async function loadEntryView(tx: DbExecutor, entryId: string): Promise<EntryView> {
  const [record] = await tx
    .select({ entry: entries, reframe: reframeDetails })
    .from(entries)
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(eq(entries.id, entryId))
    .limit(1);
  if (!record) throw new Error(`Entry ${entryId} vanished`);
  return toEntryView(record, await tagsOfEntry(tx, entryId));
}
