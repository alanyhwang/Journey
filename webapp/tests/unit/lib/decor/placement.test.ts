import { describe, expect, it } from 'vitest';

import {
  dragPatch,
  keyIntent,
  percentOnPage,
  resizeByButton,
  snapDegrees,
  type DragMode,
  type PlacedDecoration,
} from '@/lib/decor/placement';

const page = { left: 100, top: 50, width: 400, height: 500 };
const sticker: PlacedDecoration = {
  id: 's',
  kind: 'sticker',
  slug: 'owl',
  side: 'left',
  x: 50,
  y: 50,
  rotation: 0,
  scale: 1,
  z: 0,
};
const tape: PlacedDecoration = {
  id: 't',
  kind: 'washi',
  slug: 'gingham',
  side: 'left',
  x: 50,
  y: 50,
  rotation: 0,
  length: 40,
  z: 1,
};
const center = { x: 300, y: 300 };
const start = (mode: DragMode, item: PlacedDecoration, pointer = center) => ({
  mode,
  item,
  pointer,
  page,
});

describe('dragging a decoration', () => {
  it('moves freely past the page edge, so it can cross to the other page', () => {
    expect(dragPatch(start('move', sticker), { x: 700, y: 325 })).toEqual({ x: 150, y: 55 });
  });

  it('turns towards the pointer in steps of five degrees', () => {
    expect(dragPatch(start('rotate', sticker), { x: 400, y: 300 })).toEqual({ rotation: 90 });
    expect(dragPatch(start('rotate', sticker), { x: 304, y: 200 })).toEqual({ rotation: 0 });
  });

  it('scales a sticker with the distance from its centre, within limits', () => {
    const corner = start('scale', sticker, { x: 340, y: 300 });
    expect(dragPatch(corner, { x: 380, y: 300 })).toEqual({ scale: 2 });
    expect(dragPatch(corner, { x: 900, y: 300 })).toEqual({ scale: 3 });
    expect(dragPatch(corner, center)).toEqual({ scale: 0.4 });
  });

  it('stretches tape symmetrically around its centre', () => {
    expect(dragPatch(start('stretch', tape), { x: 400, y: 300 })).toEqual({ length: 50 });
  });
});

describe('decoration keys', () => {
  const press = (item: PlacedDecoration, key: string, shiftKey = false) =>
    keyIntent(item, { key, shiftKey });

  it('nudge, turn and resize', () => {
    expect(press(sticker, 'ArrowLeft')).toEqual({ type: 'change', patch: { x: 49, y: 50 } });
    expect(press(sticker, 'ArrowDown', true)).toEqual({ type: 'change', patch: { x: 50, y: 55 } });
    expect(press(sticker, ']')).toEqual({ type: 'change', patch: { rotation: 15 } });
    expect(press(sticker, '-')).toEqual({ type: 'change', patch: { scale: 0.9 } });
    expect(press(tape, '+')).toEqual({ type: 'change', patch: { length: 45 } });
  });

  it('restack, remove and let go, leaving every other key to the page', () => {
    expect(press(sticker, 'PageUp')).toEqual({ type: 'to-front' });
    expect(press(sticker, 'Backspace')).toEqual({ type: 'remove' });
    expect(press(sticker, 'Escape')).toEqual({ type: 'deselect' });
    expect(press(sticker, 'Tab')).toBeNull();
  });
});

describe('placement limits', () => {
  it('keeps percentages on the page and angles within half a turn', () => {
    expect(percentOnPage(page, { x: 200, y: 175 })).toEqual({ x: 25, y: 25 });
    expect(snapDegrees(190, 5)).toBe(-170);
  });

  it('stops the size buttons at the smallest and largest size', () => {
    expect(resizeByButton({ ...sticker, scale: 0.45 }, -1)).toEqual({ scale: 0.4 });
    expect(resizeByButton({ ...tape, length: 139 }, 1)).toEqual({ length: 140 });
  });
});
