import { and, asc, eq, inArray, notExists, sql } from 'drizzle-orm';
import { z } from 'zod';

import { isThinkingTrapId } from '../ai/thinking-traps';
import { isFutureDate, isIsoDate, todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import {
  decorations,
  entries,
  interactionCounts,
  journalDays,
  monthlyRecaps,
  reframeDetails,
  stickerUnlocks,
  users,
} from '../db/schema';
import { restoreDecorations, snapshotDecorations } from '../decorations/service';
import { decorationRecordSchema } from '../decorations/validation';
import { EMOTIONS, MAX_TEXT } from '../journal/constants';
import { JournalError } from '../journal/errors';
import type { Owner } from '../journal/service';
import { setEntryTags, tagsOfEntries } from '../journal/tags';
import { aiProviderSchema, aiTranscriptSchema, moodSchema } from '../journal/validation';
import { INTERACTIONS } from '../rewards/rules';
import { getPreferences } from '../users/preferences';

/**
 * Your journal as one JSON file (plan §3.13, §8): every day, entry, tag, reframe (with its
 * AI help), decoration, unlocked sticker and month note. It's the in-app backup next to
 * `pnpm backup` (pg_dump). Importing merges it into the journal: anything already there
 * (same id) is left alone, so importing the same file twice changes nothing.
 * API keys are never in the database, so they're never in an export.
 */

export const EXPORT_FORMAT = 'journey-export';
export const EXPORT_VERSION = 1;

const timestamp = z.iso.datetime({ offset: true });

const entrySchema = z.object({
  id: z.uuid(),
  type: z.enum(['gratitude', 'reframe']),
  body: z.string().min(1).max(MAX_TEXT),
  moodRating: moodSchema,
  position: z.number().int().min(0).max(100_000),
  createdAt: timestamp,
  updatedAt: timestamp,
  tags: z.array(z.string().max(40)).max(30).default([]),
  reframe: z
    .object({
      emotions: z.array(z.string().max(40)).max(20).default([]),
      automaticThought: z.string().max(MAX_TEXT).default(''),
      thinkingTraps: z.array(z.string().max(60)).max(20).default([]),
      finalReframe: z.string().max(MAX_TEXT).default(''),
      moodBefore: moodSchema.default(null),
      moodAfter: moodSchema.default(null),
      status: z.enum(['draft', 'complete']),
      aiProvider: aiProviderSchema.nullable().default(null),
      aiModel: z.string().max(200).nullable().default(null),
      aiTranscript: aiTranscriptSchema.nullable().default(null),
    })
    .nullable()
    .default(null),
});

export const journalExportSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.literal(EXPORT_VERSION),
  exportedAt: timestamp,
  profile: z
    .object({
      name: z.string().max(200),
      timezone: z.string().max(100),
      hemisphere: z.enum(['northern', 'southern']),
    })
    .partial()
    .default({}),
  days: z
    .array(
      z.object({
        date: z.string().refine(isIsoDate, 'Not a valid date'),
        entries: z.array(entrySchema).max(500),
        decorations: z.array(decorationRecordSchema).max(200).default([]),
      }),
    )
    .max(20_000),
  stickerUnlocks: z
    .array(
      z.object({
        slug: z.string().max(40),
        reason: z.string().max(60),
        unlockedAt: timestamp,
        seenAt: timestamp.nullable(),
      }),
    )
    .max(200)
    .default([]),
  interactions: z
    .array(z.object({ kind: z.string().max(40), count: z.number().int().min(0) }))
    .max(50)
    .default([]),
  monthlyRecaps: z
    .array(
      z.object({
        month: z.string().regex(/^\d{4}-\d{2}$/),
        summary: z.string().max(4000),
        provider: z.string().max(40),
        model: z.string().max(200),
        entryCount: z.number().int().min(0),
        generatedAt: timestamp,
      }),
    )
    .max(1200)
    .default([]),
});
export type JournalExport = z.infer<typeof journalExportSchema>;

// ── export ───────────────────────────────────────────────────────────────────

export async function exportJournal(
  owner: Owner,
): Promise<JournalExport & { preferences: unknown }> {
  const db = getDb();
  const [[user], days, rows, unlocks, interactions, recaps, preferences] = await Promise.all([
    db.select().from(users).where(eq(users.id, owner.id)),
    db
      .select({ id: journalDays.id, date: journalDays.date })
      .from(journalDays)
      .where(eq(journalDays.userId, owner.id))
      .orderBy(asc(journalDays.date)),
    db
      .select({ entry: entries, reframe: reframeDetails, dayId: journalDays.id })
      .from(entries)
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
      .where(eq(journalDays.userId, owner.id))
      .orderBy(asc(entries.type), asc(entries.position), asc(entries.createdAt)),
    db.select().from(stickerUnlocks).where(eq(stickerUnlocks.userId, owner.id)),
    db.select().from(interactionCounts).where(eq(interactionCounts.userId, owner.id)),
    db.select().from(monthlyRecaps).where(eq(monthlyRecaps.userId, owner.id)),
    getPreferences(owner),
  ]);
  const tagMap = await tagsOfEntries(
    db,
    rows.map((r) => r.entry.id),
  );
  const decos = new Map(
    await Promise.all(days.map(async (d) => [d.id, await snapshotDecorations(db, d.id)] as const)),
  );

  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    profile: user ? { name: user.name, timezone: user.timezone, hemisphere: user.hemisphere } : {},
    preferences,
    days: days.map((d) => ({
      date: d.date,
      entries: rows
        .filter((r) => r.dayId === d.id)
        .map(({ entry, reframe }) => ({
          id: entry.id,
          type: entry.type,
          body: entry.body,
          moodRating: entry.moodRating,
          position: entry.position,
          createdAt: entry.createdAt.toISOString(),
          updatedAt: entry.updatedAt.toISOString(),
          tags: tagMap.get(entry.id) ?? [],
          reframe: reframe
            ? {
                emotions: reframe.emotions,
                automaticThought: reframe.automaticThought,
                thinkingTraps: reframe.thinkingTraps,
                finalReframe: reframe.finalReframe,
                moodBefore: reframe.moodBefore,
                moodAfter: reframe.moodAfter,
                status: reframe.status,
                aiProvider: aiProviderSchema.safeParse(reframe.aiProvider).data ?? null,
                aiModel: reframe.aiModel,
                aiTranscript: reframe.aiTranscript ?? null,
              }
            : null,
        })),
      decorations: decos.get(d.id) ?? [],
    })),
    stickerUnlocks: unlocks.map((u) => ({
      slug: u.stickerSlug,
      reason: u.reason,
      unlockedAt: u.unlockedAt.toISOString(),
      seenAt: u.seenAt?.toISOString() ?? null,
    })),
    interactions: interactions.map((i) => ({ kind: i.kind, count: i.count })),
    monthlyRecaps: recaps.map((r) => ({
      month: r.yearMonth,
      summary: r.aiSummary,
      provider: r.aiProvider,
      model: r.aiModel,
      entryCount: r.entryCountAtGeneration,
      generatedAt: r.generatedAt.toISOString(),
    })),
  };
}

// ── import ───────────────────────────────────────────────────────────────────

export interface ImportSummary {
  days: number;
  entriesAdded: number;
  /** Already in the journal (same id): left as they are. */
  entriesSkipped: number;
  /** Dated after today in this journal's timezone: not imported. */
  futureSkipped: number;
  decorations: number;
}

const knownEmotions = new Set<string>(EMOTIONS);

/** Merges an export into the owner's journal. Validates everything first; all or nothing. */
export async function importJournal(owner: Owner, raw: unknown): Promise<ImportSummary> {
  if (
    typeof raw !== 'object' ||
    raw === null ||
    (raw as { format?: unknown }).format !== EXPORT_FORMAT
  ) {
    throw new JournalError('invalid_input', 'That file isn’t a Journey export.');
  }
  if ((raw as { version?: unknown }).version !== EXPORT_VERSION) {
    throw new JournalError('invalid_input', 'That export is from a different version of Journey.');
  }
  const parsed = journalExportSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new JournalError(
      'invalid_input',
      `That export looks damaged (${issue?.path.join('.') || 'file'}: ${issue?.message ?? 'invalid'}).`,
    );
  }
  const data = parsed.data;
  const summary: ImportSummary = {
    days: 0,
    entriesAdded: 0,
    entriesSkipped: 0,
    futureSkipped: 0,
    decorations: 0,
  };

  await getDb().transaction(async (tx) => {
    const touched: string[] = [];
    for (const day of data.days) {
      if (isFutureDate(day.date as IsoDate, owner.timezone)) {
        summary.futureSkipped += day.entries.length;
        continue;
      }
      if (day.entries.length === 0) continue;
      const [row] = await tx
        .insert(journalDays)
        .values({ userId: owner.id, date: day.date })
        .onConflictDoUpdate({
          target: [journalDays.userId, journalDays.date],
          set: { updatedAt: sql`${journalDays.updatedAt}` },
        })
        .returning({ id: journalDays.id });
      if (!row) continue;
      touched.push(row.id);
      let added = 0;

      for (const e of day.entries) {
        const inserted = await tx
          .insert(entries)
          .values({
            id: e.id,
            journalDayId: row.id,
            type: e.type,
            body: e.body,
            moodRating: e.type === 'gratitude' ? e.moodRating : null,
            position: e.position,
            createdAt: new Date(e.createdAt),
            updatedAt: new Date(e.updatedAt),
          })
          .onConflictDoNothing({ target: entries.id })
          .returning({ id: entries.id });
        if (inserted.length === 0) {
          summary.entriesSkipped++;
          continue;
        }
        added++;
        if (e.type === 'reframe') {
          const r = e.reframe;
          await tx.insert(reframeDetails).values({
            entryId: e.id,
            emotions: (r?.emotions ?? []).filter((x) => knownEmotions.has(x)),
            automaticThought: r?.automaticThought ?? '',
            thinkingTraps: (r?.thinkingTraps ?? []).filter(isThinkingTrapId),
            finalReframe: r?.finalReframe ?? '',
            moodBefore: r?.moodBefore ?? null,
            moodAfter: r?.moodAfter ?? null,
            status: r?.finalReframe ? 'complete' : (r?.status ?? 'draft'),
            aiProvider: r?.aiProvider ?? null,
            aiModel: r?.aiModel ?? null,
            aiTranscript: r?.aiTranscript ?? null,
          });
        }
        await setEntryTags(tx, owner, e.id, e.tags);
      }
      summary.entriesAdded += added;
      if (added > 0) summary.days++;

      const before = await tx
        .select({ id: decorations.id })
        .from(decorations)
        .where(eq(decorations.journalDayId, row.id));
      await restoreDecorations(tx, row.id, day.decorations);
      const after = await tx
        .select({ id: decorations.id })
        .from(decorations)
        .where(eq(decorations.journalDayId, row.id));
      summary.decorations += after.length - before.length;
    }

    // A page whose entries were all skipped as someone else's ids would be empty: remove it.
    if (touched.length > 0) {
      await tx
        .delete(journalDays)
        .where(
          and(
            inArray(journalDays.id, touched),
            notExists(tx.select().from(entries).where(eq(entries.journalDayId, journalDays.id))),
          ),
        );
    }

    if (data.stickerUnlocks.length > 0) {
      await tx
        .insert(stickerUnlocks)
        .values(
          data.stickerUnlocks.map((u) => ({
            userId: owner.id,
            stickerSlug: u.slug,
            reason: u.reason,
            unlockedAt: new Date(u.unlockedAt),
            seenAt: u.seenAt ? new Date(u.seenAt) : new Date(),
          })),
        )
        .onConflictDoNothing();
    }
    for (const i of data.interactions) {
      if (!(INTERACTIONS as readonly string[]).includes(i.kind)) continue;
      await tx
        .insert(interactionCounts)
        .values({ userId: owner.id, kind: i.kind, count: i.count })
        .onConflictDoUpdate({
          target: [interactionCounts.userId, interactionCounts.kind],
          set: { count: sql`greatest(${interactionCounts.count}, ${i.count})` },
        });
    }
    const thisMonth = todayIn(owner.timezone).slice(0, 7);
    const recaps = data.monthlyRecaps.filter((r) => r.month <= thisMonth);
    if (recaps.length > 0) {
      await tx
        .insert(monthlyRecaps)
        .values(
          recaps.map((r) => ({
            userId: owner.id,
            yearMonth: r.month,
            aiSummary: r.summary,
            aiProvider: r.provider,
            aiModel: r.model,
            entryCountAtGeneration: r.entryCount,
            generatedAt: new Date(r.generatedAt),
          })),
        )
        .onConflictDoNothing();
    }
  });

  return summary;
}
