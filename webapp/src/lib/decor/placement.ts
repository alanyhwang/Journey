import type { DecorationPatch, DecorationView, PageSide } from '@journey/backend/shared';

export type PlacedDecoration = Exclude<DecorationView, { kind: 'doodle' }>;
export type DragMode = 'move' | 'rotate' | 'scale' | 'stretch';

interface Point {
  x: number;
  y: number;
}

export interface PageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DragStart {
  mode: DragMode;
  pointer: Point;
  page: PageRect;
  item: PlacedDecoration;
}

const SCALE_LIMITS = { min: 0.4, max: 3 };
const LENGTH_LIMITS = { min: 8, max: 140 };
const DRAG_TURN_STEP = 5;
const KEY_TURN_STEP = 15;
const MIN_SCALE_GRIP_PX = 8;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const roundTo = (v: number, perUnit: number) => Math.round(v * perUnit) / perUnit;

export const clampPercent = (v: number) => clamp(roundTo(v, 100), 0, 100);
export const clampScale = (v: number) => clamp(roundTo(v, 100), SCALE_LIMITS.min, SCALE_LIMITS.max);
export const clampLength = (v: number) =>
  clamp(roundTo(v, 10), LENGTH_LIMITS.min, LENGTH_LIMITS.max);

export function snapDegrees(degrees: number, step: number): number {
  const snapped = Math.round(degrees / step) * step;
  return ((((snapped + 180) % 360) + 360) % 360) - 180;
}

export const oppositeSide = (side: PageSide): PageSide => (side === 'left' ? 'right' : 'left');

export function isWithin(page: PageRect, { x, y }: Point): boolean {
  return (
    x >= page.left && x <= page.left + page.width && y >= page.top && y <= page.top + page.height
  );
}

export function percentOnPage(page: PageRect, { x, y }: Point): Point {
  return {
    x: clampPercent(((x - page.left) / page.width) * 100),
    y: clampPercent(((y - page.top) / page.height) * 100),
  };
}

export function dragPatch({ mode, pointer, page, item }: DragStart, now: Point): DecorationPatch {
  const center = {
    x: page.left + (item.x / 100) * page.width,
    y: page.top + (item.y / 100) * page.height,
  };
  const distanceFromCenter = Math.hypot(now.x - center.x, now.y - center.y);

  if (mode === 'move') {
    return {
      x: roundTo(item.x + ((now.x - pointer.x) / page.width) * 100, 100),
      y: roundTo(item.y + ((now.y - pointer.y) / page.height) * 100, 100),
    };
  }
  if (mode === 'rotate') {
    const angle = (Math.atan2(now.y - center.y, now.x - center.x) * 180) / Math.PI;
    const handleIsAboveCenter = 90;
    return { rotation: snapDegrees(angle + handleIsAboveCenter, DRAG_TURN_STEP) };
  }
  if (mode === 'scale' && item.kind === 'sticker') {
    const grip = Math.hypot(pointer.x - center.x, pointer.y - center.y);
    return {
      scale: clampScale((item.scale * distanceFromCenter) / Math.max(MIN_SCALE_GRIP_PX, grip)),
    };
  }
  return { length: clampLength(((distanceFromCenter * 2) / page.width) * 100) };
}

export type KeyIntent =
  | { type: 'change'; patch: DecorationPatch }
  | { type: 'remove' | 'to-front' | 'to-back' | 'deselect' };

const NUDGE_DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export function keyIntent(
  item: PlacedDecoration,
  { key, shiftKey }: { key: string; shiftKey: boolean },
): KeyIntent | null {
  const change = (patch: DecorationPatch): KeyIntent => ({ type: 'change', patch });
  const direction = NUDGE_DIRECTIONS[key];
  if (direction) {
    const step = shiftKey ? 5 : 1;
    return change({
      x: clampPercent(item.x + direction.x * step),
      y: clampPercent(item.y + direction.y * step),
    });
  }
  switch (key) {
    case '[':
      return change({ rotation: snapDegrees(item.rotation - KEY_TURN_STEP, KEY_TURN_STEP) });
    case ']':
      return change({ rotation: snapDegrees(item.rotation + KEY_TURN_STEP, KEY_TURN_STEP) });
    case '-':
      return change(resizeByKey(item, -1));
    case '=':
    case '+':
      return change(resizeByKey(item, 1));
    case 'Delete':
    case 'Backspace':
      return { type: 'remove' };
    case 'PageUp':
      return { type: 'to-front' };
    case 'PageDown':
      return { type: 'to-back' };
    case 'Escape':
      return { type: 'deselect' };
    default:
      return null;
  }
}

function resizeByKey(item: PlacedDecoration, direction: 1 | -1): DecorationPatch {
  return item.kind === 'sticker'
    ? { scale: clampScale(item.scale + direction * 0.1) }
    : { length: clampLength(item.length + direction * 5) };
}

export function resizeByButton(item: PlacedDecoration, direction: 1 | -1): DecorationPatch {
  return item.kind === 'sticker'
    ? { scale: clampScale(item.scale + direction * 0.15) }
    : { length: clamp(item.length + direction * 8, LENGTH_LIMITS.min, LENGTH_LIMITS.max) };
}
