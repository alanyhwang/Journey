import { asc, eq } from 'drizzle-orm';

import { getDb } from '../db';
import {
  entries,
  interactionCounts,
  journalDays,
  monthlyRecaps,
  reframeDetails,
  stickerUnlocks,
  users,
} from '../db/schema';
import { snapshotDecorations } from '../decorations/records';
import type { EntryRecord } from '../journal/entry-records';
import { toReframeView } from '../journal/reframe-details';
import { tagsOfEntries } from '../journal/tags';
import type { Owner } from '../users/owner';
import { getPreferences, type Preferences } from '../users/preferences';
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  type ExportedDay,
  type ExportedEntry,
  type JournalExport,
} from './export-format';

async function exportProfile(owner: Owner): Promise<JournalExport['profile']> {
  const [user] = await getDb().select().from(users).where(eq(users.id, owner.id));
  if (!user) return {};
  return { name: user.name, timezone: user.timezone, hemisphere: user.hemisphere };
}

function toExportedEntry({ entry, reframe }: EntryRecord, tags: string[]): ExportedEntry {
  return {
    id: entry.id,
    type: entry.type,
    body: entry.body,
    moodRating: entry.moodRating,
    position: entry.position,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    tags,
    reframe: reframe ? toReframeView(reframe) : null,
  };
}

async function exportDays(owner: Owner): Promise<ExportedDay[]> {
  const db = getDb();
  const [days, records] = await Promise.all([
    db
      .select({ id: journalDays.id, date: journalDays.date })
      .from(journalDays)
      .where(eq(journalDays.userId, owner.id))
      .orderBy(asc(journalDays.date)),
    db
      .select({ entry: entries, reframe: reframeDetails })
      .from(entries)
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
      .where(eq(journalDays.userId, owner.id))
      .orderBy(asc(entries.type), asc(entries.position), asc(entries.createdAt)),
  ]);
  const tagsByEntry = await tagsOfEntries(
    db,
    records.map(({ entry }) => entry.id),
  );
  const recordsByDay = Map.groupBy(records, ({ entry }) => entry.journalDayId);

  return Promise.all(
    days.map(async (day) => ({
      date: day.date,
      entries: (recordsByDay.get(day.id) ?? []).map((record) =>
        toExportedEntry(record, tagsByEntry.get(record.entry.id) ?? []),
      ),
      decorations: await snapshotDecorations(db, day.id),
    })),
  );
}

async function exportStickerUnlocks(owner: Owner): Promise<JournalExport['stickerUnlocks']> {
  const unlocks = await getDb()
    .select()
    .from(stickerUnlocks)
    .where(eq(stickerUnlocks.userId, owner.id));
  return unlocks.map((unlock) => ({
    slug: unlock.stickerSlug,
    reason: unlock.reason,
    unlockedAt: unlock.unlockedAt.toISOString(),
    seenAt: unlock.seenAt?.toISOString() ?? null,
  }));
}

async function exportInteractions(owner: Owner): Promise<JournalExport['interactions']> {
  return getDb()
    .select({ kind: interactionCounts.kind, count: interactionCounts.count })
    .from(interactionCounts)
    .where(eq(interactionCounts.userId, owner.id));
}

async function exportMonthlyRecaps(owner: Owner): Promise<JournalExport['monthlyRecaps']> {
  const recaps = await getDb()
    .select()
    .from(monthlyRecaps)
    .where(eq(monthlyRecaps.userId, owner.id));
  return recaps.map((recap) => ({
    month: recap.yearMonth,
    summary: recap.aiSummary,
    provider: recap.aiProvider,
    model: recap.aiModel,
    entryCount: recap.entryCountAtGeneration,
    generatedAt: recap.generatedAt.toISOString(),
  }));
}

export async function exportJournal(
  owner: Owner,
): Promise<JournalExport & { preferences: Preferences }> {
  const [profile, preferences, days, unlocks, interactions, recaps] = await Promise.all([
    exportProfile(owner),
    getPreferences(owner),
    exportDays(owner),
    exportStickerUnlocks(owner),
    exportInteractions(owner),
    exportMonthlyRecaps(owner),
  ]);
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    profile,
    preferences,
    days,
    stickerUnlocks: unlocks,
    interactions,
    monthlyRecaps: recaps,
  };
}
