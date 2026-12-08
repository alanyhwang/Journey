import { and, asc, count, eq, sql } from 'drizzle-orm';
import type { z } from 'zod';

import { isFutureDate, isIsoDate, type IsoDate } from '../dates';
import { getDb, type Db } from '../db';
import { decorations, entries, journalDays, type DecorationRow } from '../db/schema';
import { JournalError } from '../journal/errors';
import type { Owner } from '../journal/service';
import { isStickerUnlocked } from '../rewards/service';
import { MAX_DECORATIONS_PER_DAY, STICKERS, WASHI_SLUGS, type WashiSlug } from './catalog';
import type { DecorationView } from './types';
import {
  decorationPatchSchema,
  doodleInputSchema,
  newDecorationSchema,
  type DecorationPatch,
  type DecorationRecord,
  type DoodleInput,
  type NewDecoration,
} from './validation';

/**
 * Decorations service (plan §3.5–3.6). Only pages that hold entries can be decorated: a
 * blank page isn't part of the book yet (plan §3.3). When a page's last entry is deleted, its
 * decorations go with it and come back with the entry on undo (see journal/service.ts).
 */

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND = 'That decoration couldn’t be found.';

function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw JournalError.fromZod(result.error);
  return result.data;
}

const isStickerSlug = (s: string | null): s is keyof typeof STICKERS => !!s && s in STICKERS;
const isWashiSlug = (s: string | null): s is WashiSlug =>
  !!s && (WASHI_SLUGS as readonly string[]).includes(s);

/** Row → view. Items whose art is no longer in the catalog are skipped. */
export function toDecorationView(row: DecorationRow): DecorationView | null {
  const base = { id: row.id, side: row.pageSide, z: row.zIndex };
  if (row.kind === 'sticker' && isStickerSlug(row.assetSlug)) {
    return {
      ...base,
      kind: 'sticker',
      slug: row.assetSlug,
      x: row.xPct,
      y: row.yPct,
      rotation: row.rotationDeg,
      scale: row.scale,
    };
  }
  if (row.kind === 'washi' && isWashiSlug(row.assetSlug)) {
    return {
      ...base,
      kind: 'washi',
      slug: row.assetSlug,
      x: row.xPct,
      y: row.yPct,
      rotation: row.rotationDeg,
      length: row.lengthPct ?? 40,
    };
  }
  if (row.kind === 'doodle') {
    return { ...base, kind: 'doodle', strokes: (row.strokeData ?? []) as DoodleStrokes };
  }
  return null;
}
type DoodleStrokes = Extract<DecorationView, { kind: 'doodle' }>['strokes'];

/** A page's decorations, bottom of the stack first. */
export async function listDecorations(tx: Executor, dayId: string): Promise<DecorationView[]> {
  const rows = await tx
    .select()
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId))
    .orderBy(asc(decorations.zIndex), asc(decorations.createdAt));
  return rows.map(toDecorationView).filter((d): d is DecorationView => d !== null);
}

/** Every stored field, for an undo snapshot. */
export async function snapshotDecorations(
  tx: Executor,
  dayId: string,
): Promise<DecorationRecord[]> {
  const rows = await tx.select().from(decorations).where(eq(decorations.journalDayId, dayId));
  return rows.map((r) => ({
    id: r.id,
    side: r.pageSide,
    kind: r.kind,
    slug: r.assetSlug,
    x: r.xPct,
    y: r.yPct,
    rotation: r.rotationDeg,
    scale: r.scale,
    length: r.lengthPct,
    z: r.zIndex,
    strokes: (r.strokeData ?? null) as DecorationRecord['strokes'],
  }));
}

/** Puts snapshot decorations back on a (re-created) day. Ids already present are skipped. */
export async function restoreDecorations(
  tx: Executor,
  dayId: string,
  records: DecorationRecord[],
): Promise<void> {
  if (records.length === 0) return;
  await tx
    .insert(decorations)
    .values(
      records.map((r) => ({
        id: r.id,
        journalDayId: dayId,
        pageSide: r.side,
        kind: r.kind,
        assetSlug: r.slug,
        xPct: r.x,
        yPct: r.y,
        rotationDeg: r.rotation,
        scale: r.scale,
        lengthPct: r.length,
        zIndex: r.z,
        strokeData: r.strokes,
      })),
    )
    .onConflictDoNothing();
}

/** The id of the owner's page for `date`, if it holds entries; otherwise a friendly error. */
async function decoratablePage(tx: Executor, owner: Owner, date: string): Promise<string> {
  if (!isIsoDate(date)) throw new JournalError('invalid_date', 'That isn’t a valid date.');
  if (isFutureDate(date as IsoDate, owner.timezone)) {
    throw new JournalError('future_date', 'That page hasn’t happened yet.');
  }
  const [row] = await tx
    .select({ id: journalDays.id, n: count(entries.id) })
    .from(journalDays)
    .leftJoin(entries, eq(entries.journalDayId, journalDays.id))
    .where(and(eq(journalDays.userId, owner.id), eq(journalDays.date, date)))
    .groupBy(journalDays.id)
    .limit(1);
  if (!row || Number(row.n) === 0) {
    throw new JournalError('blank_page', 'Write something on this page first, then decorate it.');
  }
  return row.id;
}

async function findOwned(tx: Executor, owner: Owner, id: string): Promise<DecorationRow> {
  if (!UUID.test(id)) throw new JournalError('not_found', NOT_FOUND);
  const [row] = await tx
    .select({ decoration: decorations })
    .from(decorations)
    .innerJoin(journalDays, eq(journalDays.id, decorations.journalDayId))
    .where(and(eq(decorations.id, id), eq(journalDays.userId, owner.id)))
    .limit(1);
  if (!row) throw new JournalError('not_found', NOT_FOUND);
  return row.decoration;
}

async function assertRoom(tx: Executor, dayId: string): Promise<void> {
  const [row] = await tx
    .select({ n: count() })
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId));
  if (Number(row?.n ?? 0) >= MAX_DECORATIONS_PER_DAY) {
    throw new JournalError(
      'invalid_input',
      'This page is full of decorations — remove one to add another.',
    );
  }
}

/** Sticks a sticker or a strip of washi tape on a page. */
export async function addDecoration(
  owner: Owner,
  date: string,
  input: NewDecoration,
): Promise<DecorationView> {
  const data = parse(newDecorationSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await decoratablePage(tx, owner, date);
    await assertRoom(tx, dayId);
    if (data.kind === 'sticker' && !(await isStickerUnlocked(owner, data.slug, tx))) {
      throw new JournalError('invalid_input', 'That sticker is still waiting to be found.');
    }
    const [row] = await tx
      .insert(decorations)
      .values({
        id: data.id,
        journalDayId: dayId,
        pageSide: data.side,
        kind: data.kind,
        assetSlug: data.slug,
        xPct: data.x,
        yPct: data.y,
        rotationDeg: data.rotation,
        scale: data.kind === 'sticker' ? data.scale : 1,
        lengthPct: data.kind === 'washi' ? data.length : null,
        zIndex: data.z,
      })
      .onConflictDoNothing({ target: decorations.id })
      .returning();
    // An existing id: either a retried request (then it's ours already) or not ours at all.
    const view = toDecorationView(row ?? (await findOwned(tx, owner, data.id)));
    if (!view) throw new Error('Inserted decoration has no view');
    return view;
  });
}

export async function updateDecoration(
  owner: Owner,
  id: string,
  patch: DecorationPatch,
): Promise<DecorationView> {
  const data = parse(decorationPatchSchema, patch);
  return getDb().transaction(async (tx) => {
    const current = await findOwned(tx, owner, id);
    const [row] = await tx
      .update(decorations)
      .set({
        pageSide: data.side,
        xPct: data.x,
        yPct: data.y,
        rotationDeg: data.rotation,
        scale: current.kind === 'sticker' ? data.scale : undefined,
        lengthPct: current.kind === 'washi' ? data.length : undefined,
        zIndex: data.z,
      })
      .where(eq(decorations.id, current.id))
      .returning();
    const view = row && toDecorationView(row);
    if (!view) throw new JournalError('not_found', NOT_FOUND);
    return view;
  });
}

export async function removeDecoration(owner: Owner, id: string): Promise<void> {
  await getDb().transaction(async (tx) => {
    const current = await findOwned(tx, owner, id);
    await tx.delete(decorations).where(eq(decorations.id, current.id));
  });
}

/**
 * Saves all of one page's pencil strokes (one row per page side). An empty list removes the
 * page's doodles. Returns the stored doodle, or null when there is none.
 */
export async function saveDoodle(
  owner: Owner,
  date: string,
  input: DoodleInput,
): Promise<DecorationView | null> {
  const data = parse(doodleInputSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await decoratablePage(tx, owner, date);
    const mine = and(
      eq(decorations.journalDayId, dayId),
      eq(decorations.pageSide, data.side),
      eq(decorations.kind, 'doodle'),
    );
    if (data.strokes.length === 0) {
      await tx.delete(decorations).where(mine);
      return null;
    }
    const [existing] = await tx.select({ id: decorations.id }).from(decorations).where(mine);
    if (existing) {
      const [row] = await tx
        .update(decorations)
        .set({ strokeData: data.strokes })
        .where(eq(decorations.id, existing.id))
        .returning();
      return row ? toDecorationView(row) : null;
    }
    await assertRoom(tx, dayId);
    // A new doodle layer goes on top of what's already on the page.
    const [top] = await tx
      .select({ z: sql<number>`coalesce(max(${decorations.zIndex}), -1) + 1` })
      .from(decorations)
      .where(eq(decorations.journalDayId, dayId));
    const [row] = await tx
      .insert(decorations)
      .values({
        journalDayId: dayId,
        pageSide: data.side,
        kind: 'doodle',
        zIndex: Number(top?.z ?? 0),
        strokeData: data.strokes,
      })
      .returning();
    return row ? toDecorationView(row) : null;
  });
}
