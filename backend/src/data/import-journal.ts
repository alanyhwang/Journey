import { and, count, eq, inArray, notExists, sql } from 'drizzle-orm';

import { isThinkingTrapId } from '../ai/thinking-traps';
import { isFutureDate, monthOf, todayIn, type IsoDate } from '../dates';
import { getDb, type DbExecutor } from '../db';
import {
  decorations,
  entries,
  interactionCounts,
  journalDays,
  monthlyRecaps,
  reframeDetails,
  stickerUnlocks,
} from '../db/schema';
import { restoreDecorations } from '../decorations/records';
import type { DecorationRecord } from '../decorations/validation';
import { JournalError } from '../errors';
import { EMOTIONS } from '../journal/constants';
import { columnsFromSnapshot, type ReframeColumns } from '../journal/reframe-details';
import { setEntryTags } from '../journal/tags';
import { isInteractionKind } from '../rewards/rules';
import type { Owner } from '../users/owner';
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  journalExportSchema,
  type ExportedDay,
  type ExportedEntry,
  type JournalExport,
} from './export-format';

export interface ImportSummary {
  days: number;
  entriesAdded: number;
  entriesSkipped: number;
  futureSkipped: number;
  decorations: number;
}

const knownEmotions = new Set<string>(EMOTIONS);

function parseExport(file: unknown): JournalExport {
  const header = file as { format?: unknown; version?: unknown } | null;
  if (typeof header !== 'object' || header?.format !== EXPORT_FORMAT) {
    throw new JournalError('invalid_input', 'That file isn’t a Journey export.');
  }
  if (header.version !== EXPORT_VERSION) {
    throw new JournalError('invalid_input', 'That export is from a different version of Journey.');
  }
  const parsed = journalExportSchema.safeParse(file);
  if (parsed.success) return parsed.data;

  const issue = parsed.error.issues[0];
  const location = issue?.path.join('.') || 'file';
  throw new JournalError(
    'invalid_input',
    `That export looks damaged (${location}: ${issue?.message ?? 'invalid'}).`,
  );
}

async function getOrCreateDayKeepingUpdatedAt(
  tx: DbExecutor,
  owner: Owner,
  date: IsoDate,
): Promise<string> {
  const [day] = await tx
    .insert(journalDays)
    .values({ userId: owner.id, date })
    .onConflictDoUpdate({
      target: [journalDays.userId, journalDays.date],
      set: { updatedAt: sql`${journalDays.updatedAt}` },
    })
    .returning({ id: journalDays.id });
  if (!day) throw new Error('Failed to create journal day');
  return day.id;
}

function importedReframeColumns(reframe: ExportedEntry['reframe']): ReframeColumns {
  const columns = columnsFromSnapshot(reframe);
  return {
    ...columns,
    emotions: columns.emotions.filter((emotion) => knownEmotions.has(emotion)),
    thinkingTraps: columns.thinkingTraps.filter(isThinkingTrapId),
    status: columns.finalReframe ? 'complete' : columns.status,
  };
}

async function addEntryIfMissing(
  tx: DbExecutor,
  owner: Owner,
  journalDayId: string,
  entry: ExportedEntry,
): Promise<boolean> {
  const inserted = await tx
    .insert(entries)
    .values({
      id: entry.id,
      journalDayId,
      type: entry.type,
      body: entry.body,
      moodRating: entry.type === 'gratitude' ? entry.moodRating : null,
      position: entry.position,
      createdAt: new Date(entry.createdAt),
      updatedAt: new Date(entry.updatedAt),
    })
    .onConflictDoNothing({ target: entries.id })
    .returning({ id: entries.id });
  if (inserted.length === 0) return false;

  if (entry.type === 'reframe') {
    await tx
      .insert(reframeDetails)
      .values({ entryId: entry.id, ...importedReframeColumns(entry.reframe) });
  }
  await setEntryTags(tx, owner, entry.id, entry.tags);
  return true;
}

async function countDecorations(tx: DbExecutor, dayId: string): Promise<number> {
  const [row] = await tx
    .select({ total: count() })
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId));
  return row?.total ?? 0;
}

async function addMissingDecorations(
  tx: DbExecutor,
  dayId: string,
  records: DecorationRecord[],
): Promise<number> {
  const before = await countDecorations(tx, dayId);
  await restoreDecorations(tx, dayId, records);
  return (await countDecorations(tx, dayId)) - before;
}

async function removeDaysWithoutEntries(tx: DbExecutor, dayIds: string[]): Promise<void> {
  if (dayIds.length === 0) return;
  await tx
    .delete(journalDays)
    .where(
      and(
        inArray(journalDays.id, dayIds),
        notExists(tx.select().from(entries).where(eq(entries.journalDayId, journalDays.id))),
      ),
    );
}

async function importDays(
  tx: DbExecutor,
  owner: Owner,
  days: ExportedDay[],
): Promise<ImportSummary> {
  const summary: ImportSummary = {
    days: 0,
    entriesAdded: 0,
    entriesSkipped: 0,
    futureSkipped: 0,
    decorations: 0,
  };
  const touchedDayIds: string[] = [];

  for (const day of days) {
    if (isFutureDate(day.date, owner.timezone)) {
      summary.futureSkipped += day.entries.length;
      continue;
    }
    if (day.entries.length === 0) continue;

    const dayId = await getOrCreateDayKeepingUpdatedAt(tx, owner, day.date);
    touchedDayIds.push(dayId);

    let added = 0;
    for (const entry of day.entries) {
      if (await addEntryIfMissing(tx, owner, dayId, entry)) added++;
    }
    summary.entriesAdded += added;
    summary.entriesSkipped += day.entries.length - added;
    if (added > 0) summary.days++;
    summary.decorations += await addMissingDecorations(tx, dayId, day.decorations);
  }

  await removeDaysWithoutEntries(tx, touchedDayIds);
  return summary;
}

async function importStickerUnlocks(
  tx: DbExecutor,
  owner: Owner,
  unlocks: JournalExport['stickerUnlocks'],
): Promise<void> {
  if (unlocks.length === 0) return;
  const alreadyCelebratedAt = new Date();
  await tx
    .insert(stickerUnlocks)
    .values(
      unlocks.map((unlock) => ({
        userId: owner.id,
        stickerSlug: unlock.slug,
        reason: unlock.reason,
        unlockedAt: new Date(unlock.unlockedAt),
        seenAt: unlock.seenAt ? new Date(unlock.seenAt) : alreadyCelebratedAt,
      })),
    )
    .onConflictDoNothing();
}

async function importInteractions(
  tx: DbExecutor,
  owner: Owner,
  interactions: JournalExport['interactions'],
): Promise<void> {
  for (const { kind, count: importedCount } of interactions) {
    if (!isInteractionKind(kind)) continue;
    await tx
      .insert(interactionCounts)
      .values({ userId: owner.id, kind, count: importedCount })
      .onConflictDoUpdate({
        target: [interactionCounts.userId, interactionCounts.kind],
        set: { count: sql`greatest(${interactionCounts.count}, ${importedCount})` },
      });
  }
}

async function importMonthlyRecaps(
  tx: DbExecutor,
  owner: Owner,
  recaps: JournalExport['monthlyRecaps'],
): Promise<void> {
  const currentMonth = monthOf(todayIn(owner.timezone));
  const pastOrCurrent = recaps.filter((recap) => recap.month <= currentMonth);
  if (pastOrCurrent.length === 0) return;
  await tx
    .insert(monthlyRecaps)
    .values(
      pastOrCurrent.map((recap) => ({
        userId: owner.id,
        yearMonth: recap.month,
        aiSummary: recap.summary,
        aiProvider: recap.provider,
        aiModel: recap.model,
        entryCountAtGeneration: recap.entryCount,
        generatedAt: new Date(recap.generatedAt),
      })),
    )
    .onConflictDoNothing();
}

export async function importJournal(owner: Owner, file: unknown): Promise<ImportSummary> {
  const exported = parseExport(file);
  return getDb().transaction(async (tx) => {
    const summary = await importDays(tx, owner, exported.days);
    await importStickerUnlocks(tx, owner, exported.stickerUnlocks);
    await importInteractions(tx, owner, exported.interactions);
    await importMonthlyRecaps(tx, owner, exported.monthlyRecaps);
    return summary;
  });
}
