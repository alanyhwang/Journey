import { describe, expect, it } from 'vitest';

import { boundsWithin, clampOffset, nudgeFor } from '@/lib/journal-placement';

const viewport = { width: 1000, height: 800 };
const box = { left: 100, right: 700, top: 50, bottom: 650 };

describe('journal placement', () => {
  it('keeps the journal inside the window with a small gap', () => {
    const bounds = boundsWithin(viewport, box, { x: 0, y: 0 });
    expect(clampOffset({ x: 9999, y: -9999 }, bounds)).toEqual({ x: 292, y: -42 });
  });

  it('leaves an axis alone when the journal is larger than the window', () => {
    const bounds = boundsWithin({ width: 500, height: 800 }, box, { x: 0, y: 0 });
    expect(clampOffset({ x: 30, y: 0 }, bounds)).toEqual({ x: 30, y: 0 });
  });

  it('nudges with the arrow keys, further with shift', () => {
    expect(nudgeFor('ArrowLeft', false)).toEqual({ x: -16, y: 0 });
    expect(nudgeFor('ArrowDown', true)).toEqual({ x: 0, y: 64 });
    expect(nudgeFor('Enter', false)).toBeNull();
  });
});
