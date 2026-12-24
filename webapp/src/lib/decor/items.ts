import type {
  DecorationView,
  DoodleStroke,
  PageSide,
  StickerSlug,
  WashiSlug,
} from '@journey/backend/shared';

import type { PlacedDecoration } from './placement';

export type Doodle = Extract<DecorationView, { kind: 'doodle' }>;

const LOCAL_DOODLE_PREFIX = 'doodle-';

const localDoodleId = (side: PageSide) => `${LOCAL_DOODLE_PREFIX}${side}`;
export const isUnsavedDoodle = (id: string) => id.startsWith(LOCAL_DOODLE_PREFIX);

export const sortByZ = (items: DecorationView[]) => [...items].sort((a, b) => a.z - b.z);
export const topZ = (items: DecorationView[]) => items.reduce((z, d) => Math.max(z, d.z), -1) + 1;

export const doodleOn = (items: DecorationView[], side: PageSide) =>
  items.find((d): d is Doodle => d.kind === 'doodle' && d.side === side);

export type DecorationPick =
  { kind: 'sticker'; slug: StickerSlug } | { kind: 'washi'; slug: WashiSlug };

export type NewDecoration = DecorationPick & { side: PageSide; x: number; y: number };

const NEW_WASHI_LENGTH = 42;
const STICKER_TILT_LIMIT = 8;

export function placeNew(
  { side, x, y, ...pick }: NewDecoration,
  id: string,
  z: number,
  random: () => number,
): PlacedDecoration {
  const handStuckTilt = Math.round((random() * 2 - 1) * STICKER_TILT_LIMIT);
  const spot = { id, side, x, y, z };
  return pick.kind === 'sticker'
    ? { ...pick, ...spot, rotation: handStuckTilt, scale: 1 }
    : { ...pick, ...spot, rotation: handStuckTilt / 2, length: NEW_WASHI_LENGTH };
}

export function withStrokes(
  items: DecorationView[],
  side: PageSide,
  strokes: DoodleStroke[],
): DecorationView[] {
  const existing = doodleOn(items, side);
  if (existing) {
    return strokes.length === 0
      ? items.filter((d) => d !== existing)
      : items.map((d) => (d === existing ? { ...existing, strokes } : d));
  }
  if (strokes.length === 0) return items;
  return [...items, { id: localDoodleId(side), kind: 'doodle', side, strokes, z: topZ(items) }];
}
