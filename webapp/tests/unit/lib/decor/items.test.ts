import type { DecorationView, DoodleStroke } from '@journey/backend/shared';
import { describe, expect, it } from 'vitest';

import { doodleOn, isUnsavedDoodle, placeNew, topZ, withStrokes } from '@/lib/decor/items';

const strokes: DoodleStroke[] = [{ color: 'rose', size: 1, points: [1, 1, 2, 2] }];
const owl = placeNew({ kind: 'sticker', slug: 'owl', side: 'left', x: 10, y: 20 }, 'a', 4, () => 1);

describe('decoration items', () => {
  it('sticks new things on with a slight tilt, tape less than stickers', () => {
    expect(owl).toMatchObject({ rotation: 8, scale: 1, z: 4, side: 'left' });
    const tape = placeNew(
      { kind: 'washi', slug: 'snow', side: 'right', x: 1, y: 2 },
      'b',
      0,
      () => 1,
    );
    expect(tape).toMatchObject({ rotation: 4, length: 42 });
  });

  it('puts the first doodle on top and marks it as not saved yet', () => {
    const items = withStrokes([owl], 'left', strokes);
    const doodle = doodleOn(items, 'left')!;
    expect(doodle).toMatchObject({ strokes, z: 5 });
    expect(isUnsavedDoodle(doodle.id)).toBe(true);
    expect(doodleOn(items, 'right')).toBeUndefined();
  });

  it('keeps one doodle per page and drops it once everything is rubbed out', () => {
    const items: DecorationView[] = withStrokes([owl], 'left', strokes);
    expect(withStrokes(items, 'left', [...strokes, ...strokes])).toHaveLength(2);
    expect(withStrokes(items, 'left', [])).toEqual([owl]);
    expect(withStrokes([owl], 'left', [])).toEqual([owl]);
  });

  it('stacks above everything there', () => {
    expect(topZ([])).toBe(0);
    expect(topZ([owl])).toBe(5);
  });
});
