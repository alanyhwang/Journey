import { and, asc, eq, gt, lt, lte, max, min, sql } from 'drizzle-orm';
import type { z } from 'zod';

import { isFutureDate, isIsoDate, todayIn, type IsoDate } from '../dates';
import { getDb, type Db } from '../db';
import {
  entries,
  journalDays,
  reframeDetails,
  type EntryRow,
  type ReframeDetailRow,
  type User,
} from '../db/schema';
import { listDecorations, restoreDecorations, snapshotDecorations } from '../decorations/service';
import { JournalError } from './errors';
import { setEntryTags, tagsFor, tagsOfEntries } from './tags';
import { dayMood } from './mood';
import type { EntryView, JournalDayView } from './types';
import {
  deletedEntrySchema,
  gratitudeInputSchema,
  reframeInputSchema,
  type DeletedEntry,
  type GratitudeInput,
  type ReframeInput,
} from './validation';

/**
 * Journal service (plan §3.3–3.4). Every function takes the owner explicitly and scopes all
 * reads/writes to them, so the same code works unchanged once multi-user arrives.
 */

export type Owner = Pick<User, 'id' | 'timezone'>;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── helpers ──────────────────────────────────────────────────────────────────

function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw JournalError.fromZod(result.error);
  return result.data;
}

function assertJournalDate(date: string, timeZone: string): asserts date is IsoDate {
  if (!isIsoDate(date)) throw new JournalError('invalid_date', 'That isn’t a valid date.');
  if (isFutureDate(date, timeZone)) {
    throw new JournalError(
      'future_date',
      'That page hasn’t happened yet — you can only write up to today.',
    );
  }
}

function toEntryView(
  entry: EntryRow,
  reframe: ReframeDetailRow | null,
  tagNames: string[] = [],
): EntryView {
  return {
    id: entry.id,
    type: entry.type,
    body: entry.body,
    moodRating: entry.moodRating,
    position: entry.position,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    reframe:
      entry.type === 'reframe' && reframe
        ? {
            emotions: reframe.emotions,
            automaticThought: reframe.automaticThought,
            thinkingTraps: reframe.thinkingTraps,
            finalReframe: reframe.finalReframe,
            moodBefore: reframe.moodBefore,
            moodAfter: reframe.moodAfter,
            status: reframe.status,
            aiProvider: aiProviderOf(reframe.aiProvider),
            aiModel: reframe.aiModel,
            aiTranscript: reframe.aiTranscript ?? null,
          }
        : null,
    tags: tagNames,
  };
}

const aiProviderOf = (v: string | null) =>
  v === 'local' || v === 'anthropic' || v === 'openai' ? v : null;

/** Get-or-create the journal day row for `date`, returning its id. */
async function ensureDay(tx: Executor, owner: Owner, date: IsoDate): Promise<string> {
  const [row] = await tx
    .insert(journalDays)
    .values({ userId: owner.id, date })
    .onConflictDoUpdate({
      target: [journalDays.userId, journalDays.date],
      set: { updatedAt: new Date() },
    })
    .returning({ id: journalDays.id });
  if (!row) throw new Error('Failed to create journal day');
  return row.id;
}

async function nextPosition(tx: Executor, dayId: string, type: EntryRow['type']): Promise<number> {
  const [row] = await tx
    .select({ next: sql<number>`coalesce(max(${entries.position}), -1) + 1` })
    .from(entries)
    .where(and(eq(entries.journalDayId, dayId), eq(entries.type, type)));
  return Number(row?.next ?? 0);
}

/** Loads an entry the owner may touch, or throws not_found. */
async function findOwnedEntry(tx: Executor, owner: Owner, entryId: string) {
  if (!UUID.test(entryId)) throw new JournalError('not_found', 'That entry couldn’t be found.');
  const [row] = await tx
    .select({ entry: entries, reframe: reframeDetails, date: journalDays.date })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(and(eq(entries.id, entryId), eq(journalDays.userId, owner.id)))
    .limit(1);
  if (!row) throw new JournalError('not_found', 'That entry couldn’t be found.');
  return row;
}

async function loadEntryView(tx: Executor, entryId: string): Promise<EntryView> {
  const [row] = await tx
    .select({ entry: entries, reframe: reframeDetails })
    .from(entries)
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(eq(entries.id, entryId))
    .limit(1);
  if (!row) throw new Error(`Entry ${entryId} vanished`);
  const tagMap = await tagsOfEntries(tx, [entryId]);
  return toEntryView(row.entry, row.reframe, tagMap.get(entryId) ?? []);
}

// ── reads ────────────────────────────────────────────────────────────────────

/** One spread of the journal. Dates with no entries come back as a blank page (`exists: false`). */
export async function getJournalDay(owner: Owner, date: string): Promise<JournalDayView> {
  assertJournalDate(date, owner.timezone);
  const db = getDb();
  const today = todayIn(owner.timezone);
  const mine = eq(journalDays.userId, owner.id);

  const [day] = await db
    .select({ id: journalDays.id })
    .from(journalDays)
    .where(and(mine, eq(journalDays.date, date)))
    .limit(1);

  const rows = day
    ? await db
        .select({ entry: entries, reframe: reframeDetails })
        .from(entries)
        .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
        .where(eq(entries.journalDayId, day.id))
        .orderBy(asc(entries.position), asc(entries.createdAt))
    : [];

  const [[prev], [next]] = await Promise.all([
    db
      .select({ date: max(journalDays.date) })
      .from(journalDays)
      .where(and(mine, lt(journalDays.date, date))),
    db
      .select({ date: min(journalDays.date) })
      .from(journalDays)
      .where(and(mine, gt(journalDays.date, date), lte(journalDays.date, today))),
  ]);

  const tagMap = await tagsOfEntries(
    db,
    rows.map((r) => r.entry.id),
  );
  const views = rows.map((r) => toEntryView(r.entry, r.reframe, tagMap.get(r.entry.id) ?? []));
  const decorated = day && views.length > 0 ? await listDecorations(db, day.id) : [];
  return {
    date,
    today,
    isToday: date === today,
    exists: views.length > 0,
    gratitude: views.filter((e) => e.type === 'gratitude'),
    reframes: views.filter((e) => e.type === 'reframe'),
    dayMood: dayMood(views),
    decorations: decorated,
    previousDate: prev?.date ?? null,
    nextDate: next?.date ?? null,
  };
}

// ── writes ───────────────────────────────────────────────────────────────────

export async function createGratitudeEntry(
  owner: Owner,
  date: string,
  input: GratitudeInput,
): Promise<EntryView> {
  assertJournalDate(date, owner.timezone);
  const data = parse(gratitudeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await ensureDay(tx, owner, date);
    const position = await nextPosition(tx, dayId, 'gratitude');
    const [entry] = await tx
      .insert(entries)
      .values({
        journalDayId: dayId,
        type: 'gratitude',
        body: data.body,
        moodRating: data.moodRating,
        position,
      })
      .returning();
    if (!entry) throw new Error('Failed to insert entry');
    await setEntryTags(tx, owner, entry.id, tagsFor(data.tags, data.body));
    return loadEntryView(tx, entry.id);
  });
}

export async function createReframeEntry(
  owner: Owner,
  date: string,
  input: ReframeInput,
): Promise<EntryView> {
  assertJournalDate(date, owner.timezone);
  const data = parse(reframeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await ensureDay(tx, owner, date);
    const position = await nextPosition(tx, dayId, 'reframe');
    const [entry] = await tx
      .insert(entries)
      .values({
        journalDayId: dayId,
        type: 'reframe',
        body: data.situation,
        moodRating: null,
        position,
      })
      .returning();
    if (!entry) throw new Error('Failed to insert entry');
    await tx.insert(reframeDetails).values({ entryId: entry.id, ...reframeDetail(data) });
    await setEntryTags(tx, owner, entry.id, reframeTags(data));
    return loadEntryView(tx, entry.id);
  });
}

/** Chips plus #hashtags anywhere in the reframe. */
function reframeTags(data: z.output<typeof reframeInputSchema>): string[] {
  return tagsFor(data.tags, data.situation, data.automaticThought, data.finalReframe);
}

/** The reframe_details columns for a validated reframe (complete once a reframe is written). */
function reframeDetail(data: z.output<typeof reframeInputSchema>) {
  return {
    emotions: data.emotions,
    automaticThought: data.automaticThought,
    thinkingTraps: data.thinkingTraps,
    finalReframe: data.finalReframe,
    moodBefore: data.moodBefore,
    moodAfter: data.moodAfter,
    status: data.finalReframe ? ('complete' as const) : ('draft' as const),
    aiProvider: data.aiProvider,
    aiModel: data.aiModel,
    aiTranscript: data.aiTranscript,
  };
}

export async function updateGratitudeEntry(
  owner: Owner,
  entryId: string,
  input: GratitudeInput,
): Promise<EntryView> {
  const data = parse(gratitudeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const { entry } = await findOwnedEntry(tx, owner, entryId);
    if (entry.type !== 'gratitude')
      throw new JournalError('not_found', 'That entry couldn’t be found.');
    await tx
      .update(entries)
      .set({ body: data.body, moodRating: data.moodRating })
      .where(eq(entries.id, entry.id));
    await setEntryTags(tx, owner, entry.id, tagsFor(data.tags, data.body));
    return loadEntryView(tx, entry.id);
  });
}

export async function updateReframeEntry(
  owner: Owner,
  entryId: string,
  input: ReframeInput,
): Promise<EntryView> {
  const data = parse(reframeInputSchema, input);
  return getDb().transaction(async (tx) => {
    const { entry } = await findOwnedEntry(tx, owner, entryId);
    if (entry.type !== 'reframe')
      throw new JournalError('not_found', 'That entry couldn’t be found.');
    await tx.update(entries).set({ body: data.situation }).where(eq(entries.id, entry.id));
    const detail = reframeDetail(data);
    await tx
      .insert(reframeDetails)
      .values({ entryId: entry.id, ...detail })
      .onConflictDoUpdate({ target: reframeDetails.entryId, set: detail });
    await setEntryTags(tx, owner, entry.id, reframeTags(data));
    return loadEntryView(tx, entry.id);
  });
}

/**
 * Deletes an entry and returns a snapshot for undo. A day left without entries is removed
 * too, so the book never holds empty pages (plan §3.3).
 */
export async function deleteEntry(owner: Owner, entryId: string): Promise<DeletedEntry> {
  return getDb().transaction(async (tx) => {
    const { entry, reframe, date } = await findOwnedEntry(tx, owner, entryId);
    const snapshot: DeletedEntry = {
      id: entry.id,
      date,
      type: entry.type,
      body: entry.body,
      moodRating: entry.moodRating,
      position: entry.position,
      createdAt: entry.createdAt.toISOString(),
      reframe: reframe
        ? {
            emotions: reframe.emotions,
            automaticThought: reframe.automaticThought,
            thinkingTraps: reframe.thinkingTraps,
            finalReframe: reframe.finalReframe,
            moodBefore: reframe.moodBefore,
            moodAfter: reframe.moodAfter,
            status: reframe.status,
            aiProvider: aiProviderOf(reframe.aiProvider),
            aiModel: reframe.aiModel,
            aiTranscript: reframe.aiTranscript ?? null,
          }
        : null,
      tags: (await tagsOfEntries(tx, [entry.id])).get(entry.id) ?? [],
      decorations: [],
    };

    await tx.delete(entries).where(eq(entries.id, entry.id));
    const [remaining] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(entries)
      .where(eq(entries.journalDayId, entry.journalDayId));
    if (Number(remaining?.n ?? 0) === 0) {
      // The page goes too, and its decorations with it; keep them so undo can bring them back.
      snapshot.decorations = await snapshotDecorations(tx, entry.journalDayId);
      await tx.delete(journalDays).where(eq(journalDays.id, entry.journalDayId));
    }
    return snapshot;
  });
}

/** Puts a deleted entry back (undo). Idempotent: restoring twice keeps one copy. */
export async function restoreEntry(owner: Owner, snapshot: unknown): Promise<EntryView> {
  const data = parse(deletedEntrySchema, snapshot);
  assertJournalDate(data.date, owner.timezone);
  return getDb().transaction(async (tx) => {
    const dayId = await ensureDay(tx, owner, data.date);
    const inserted = await tx
      .insert(entries)
      .values({
        id: data.id,
        journalDayId: dayId,
        type: data.type,
        body: data.body,
        moodRating: data.type === 'gratitude' ? data.moodRating : null,
        position: data.position,
        createdAt: new Date(data.createdAt),
      })
      .onConflictDoNothing({ target: entries.id })
      .returning({ id: entries.id });

    if (inserted.length > 0 && data.type === 'reframe') {
      const r = data.reframe;
      await tx.insert(reframeDetails).values({
        entryId: data.id,
        emotions: r?.emotions ?? [],
        automaticThought: r?.automaticThought ?? '',
        thinkingTraps: r?.thinkingTraps ?? [],
        finalReframe: r?.finalReframe ?? '',
        moodBefore: r?.moodBefore ?? null,
        moodAfter: r?.moodAfter ?? null,
        status: r?.status ?? 'draft',
        aiProvider: r?.aiProvider ?? null,
        aiModel: r?.aiModel ?? null,
        aiTranscript: r?.aiTranscript ?? null,
      });
    }
    // Re-check ownership (the id might belong to someone else's existing entry).
    await findOwnedEntry(tx, owner, data.id);
    if (inserted.length > 0) {
      await setEntryTags(tx, owner, data.id, data.tags);
      await restoreDecorations(tx, dayId, data.decorations);
    }
    return loadEntryView(tx, data.id);
  });
}
