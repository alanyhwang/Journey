import { and, count, eq, sql } from 'drizzle-orm';

import { isFutureDate, isIsoDate } from '../dates';
import { getDb, type DbExecutor } from '../db';
import { decorations, entries, journalDays, type DecorationRow } from '../db/schema';
import { JournalError } from '../errors';
import { isStickerUnlocked } from '../rewards/service';
import type { Owner } from '../users/owner';
import { isUuid, parseInput } from '../validation';
import { MAX_DECORATIONS_PER_DAY } from './catalog';
import { toDecorationView } from './records';
import type { DecorationView } from './types';
import {
  decorationPatchSchema,
  doodleInputSchema,
  newDecorationSchema,
  type DecorationPatch,
  type DoodleInput,
  type NewDecoration,
} from './validation';

function decorationNotFound(): JournalError {
  return new JournalError('not_found', 'That decoration couldn’t be found.');
}

async function requireDecoratableDay(tx: DbExecutor, owner: Owner, date: string): Promise<string> {
  if (!isIsoDate(date)) throw new JournalError('invalid_date', 'That isn’t a valid date.');
  if (isFutureDate(date, owner.timezone)) {
    throw new JournalError('future_date', 'That page hasn’t happened yet.');
  }
  const [day] = await tx
    .select({ id: journalDays.id, entryCount: count(entries.id) })
    .from(journalDays)
    .leftJoin(entries, eq(entries.journalDayId, journalDays.id))
    .where(and(eq(journalDays.userId, owner.id), eq(journalDays.date, date)))
    .groupBy(journalDays.id)
    .limit(1);
  if (!day || day.entryCount === 0) {
    throw new JournalError('blank_page', 'Write something on this page first, then decorate it.');
  }
  return day.id;
}

async function findOwnedDecoration(
  tx: DbExecutor,
  owner: Owner,
  id: string,
): Promise<DecorationRow> {
  if (!isUuid(id)) throw decorationNotFound();
  const [row] = await tx
    .select({ decoration: decorations })
    .from(decorations)
    .innerJoin(journalDays, eq(journalDays.id, decorations.journalDayId))
    .where(and(eq(decorations.id, id), eq(journalDays.userId, owner.id)))
    .limit(1);
  if (!row) throw decorationNotFound();
  return row.decoration;
}

async function assertRoomOnPage(tx: DbExecutor, dayId: string): Promise<void> {
  const [existing] = await tx
    .select({ decorations: count() })
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId));
  if ((existing?.decorations ?? 0) >= MAX_DECORATIONS_PER_DAY) {
    throw new JournalError(
      'invalid_input',
      'This page is full of decorations — remove one to add another.',
    );
  }
}

async function zIndexAboveEverything(tx: DbExecutor, dayId: string): Promise<number> {
  const [row] = await tx
    .select({ next: sql<number>`coalesce(max(${decorations.zIndex}), -1) + 1` })
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId));
  return Number(row?.next ?? 0);
}

export async function addDecoration(
  owner: Owner,
  date: string,
  input: NewDecoration,
): Promise<DecorationView> {
  const data = parseInput(newDecorationSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await requireDecoratableDay(tx, owner, date);
    await assertRoomOnPage(tx, dayId);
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
    const addedOrAlreadyThere = row ?? (await findOwnedDecoration(tx, owner, data.id));
    const view = toDecorationView(addedOrAlreadyThere);
    if (!view) throw new Error('Inserted decoration has no view');
    return view;
  });
}

export async function updateDecoration(
  owner: Owner,
  id: string,
  patch: DecorationPatch,
): Promise<DecorationView> {
  const data = parseInput(decorationPatchSchema, patch);
  return getDb().transaction(async (tx) => {
    const current = await findOwnedDecoration(tx, owner, id);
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
    if (!view) throw decorationNotFound();
    return view;
  });
}

export async function removeDecoration(owner: Owner, id: string): Promise<void> {
  await getDb().transaction(async (tx) => {
    const current = await findOwnedDecoration(tx, owner, id);
    await tx.delete(decorations).where(eq(decorations.id, current.id));
  });
}

export async function saveDoodle(
  owner: Owner,
  date: string,
  input: DoodleInput,
): Promise<DecorationView | null> {
  const data = parseInput(doodleInputSchema, input);
  return getDb().transaction(async (tx) => {
    const dayId = await requireDecoratableDay(tx, owner, date);
    const isThisPagesDoodle = and(
      eq(decorations.journalDayId, dayId),
      eq(decorations.pageSide, data.side),
      eq(decorations.kind, 'doodle'),
    );
    if (data.strokes.length === 0) {
      await tx.delete(decorations).where(isThisPagesDoodle);
      return null;
    }
    const [existing] = await tx
      .select({ id: decorations.id })
      .from(decorations)
      .where(isThisPagesDoodle);
    if (existing) {
      const [row] = await tx
        .update(decorations)
        .set({ strokeData: data.strokes })
        .where(eq(decorations.id, existing.id))
        .returning();
      return row ? toDecorationView(row) : null;
    }
    await assertRoomOnPage(tx, dayId);
    const [row] = await tx
      .insert(decorations)
      .values({
        journalDayId: dayId,
        pageSide: data.side,
        kind: 'doodle',
        zIndex: await zIndexAboveEverything(tx, dayId),
        strokeData: data.strokes,
      })
      .returning();
    return row ? toDecorationView(row) : null;
  });
}
