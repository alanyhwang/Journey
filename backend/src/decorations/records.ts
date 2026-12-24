import { asc, eq } from 'drizzle-orm';

import type { DbExecutor } from '../db';
import { decorations, type DecorationRow } from '../db/schema';
import { STICKERS, WASHI_SLUGS, type StickerSlug, type WashiSlug } from './catalog';
import type { DecorationView } from './types';
import type { DecorationRecord, DoodleStroke } from './validation';

const DEFAULT_WASHI_LENGTH_PCT = 40;

const isStickerSlug = (slug: string | null): slug is StickerSlug =>
  slug !== null && slug in STICKERS;
const isWashiSlug = (slug: string | null): slug is WashiSlug =>
  slug !== null && (WASHI_SLUGS as readonly string[]).includes(slug);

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
      length: row.lengthPct ?? DEFAULT_WASHI_LENGTH_PCT,
    };
  }
  if (row.kind === 'doodle') {
    return { ...base, kind: 'doodle', strokes: (row.strokeData ?? []) as DoodleStroke[] };
  }
  return null;
}
export async function listDecorations(tx: DbExecutor, dayId: string): Promise<DecorationView[]> {
  const rows = await tx
    .select()
    .from(decorations)
    .where(eq(decorations.journalDayId, dayId))
    .orderBy(asc(decorations.zIndex), asc(decorations.createdAt));
  return rows.map(toDecorationView).filter((d): d is DecorationView => d !== null);
}

export async function snapshotDecorations(
  tx: DbExecutor,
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

export async function restoreDecorations(
  tx: DbExecutor,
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
