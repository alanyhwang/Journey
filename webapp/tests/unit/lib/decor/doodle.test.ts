import type { DoodleStroke } from '@journey/backend/shared';
import { describe, expect, it } from 'vitest';

import { dieCut, DIE_CUT } from '@/lib/decor/art';
import { DOODLE_CELL, erase, extend, strokeCells, toPct } from '@/lib/decor/doodle';

const box = { width: 300, height: 300 };
const line = (points: number[]): DoodleStroke => ({ color: 'graphite', size: 1, points });

describe('doodle strokes', () => {
  it('converts pointer positions to rounded page percentages', () => {
    expect(toPct(150, 75, box)).toEqual([50, 25]);
    expect(toPct(1, 2, { width: 3, height: 3 })).toEqual([33.33, 66.67]);
  });

  it('fills in points so neighbours are at most one doodle pixel apart', () => {
    // 0% → 10% of 300 px is 30 px: ten 3 px steps.
    const points = extend([0, 0], 10, 0, box);
    expect(points.length / 2).toBe(11);
    expect(points.slice(-2)).toEqual([10, 0]);
    // No movement adds nothing.
    expect(extend(points, 10, 0, box)).toBe(points);
  });

  it('erases only what the eraser touches, splitting the stroke in two', () => {
    const stroke = line(extend([0, 50], 100, 50, box)); // a line across the page
    const result = erase([stroke], 50, 50, box, 9);
    expect(result).toHaveLength(2);
    const [left, right] = result;
    expect(Math.max(...left!.points.filter((_, i) => i % 2 === 0))).toBeLessThan(47);
    expect(Math.min(...right!.points.filter((_, i) => i % 2 === 0))).toBeGreaterThan(53);
  });

  it('leaves strokes alone (same array) when the eraser misses', () => {
    const strokes = [line([10, 10, 12, 10])];
    expect(erase(strokes, 80, 80, box)).toBe(strokes);
  });

  it('sweeps away crumbs left by a cut', () => {
    const strokes = [line([10, 10, 13, 10])];
    expect(erase(strokes, 13, 10, box, 4)).toEqual([]);
  });

  it('joins points with unbroken pixel lines', () => {
    const cells = strokeCells(line([0, 0, 10, 10]), box); // 30 px diagonal = 10 cells
    expect(cells[0]).toEqual([0, 0]);
    expect(cells.at(-1)).toEqual([30 / DOODLE_CELL, 30 / DOODLE_CELL]);
    for (let i = 1; i < cells.length; i++) {
      const [ax, ay] = cells[i - 1]!;
      const [bx, by] = cells[i]!;
      expect(Math.max(Math.abs(ax - bx), Math.abs(ay - by))).toBe(1);
    }
  });
});

describe('die-cut stickers', () => {
  it('grows a two-pixel white border around the art', () => {
    const cut = dieCut(['k']);
    expect(cut).toEqual([
      `.${DIE_CUT}${DIE_CUT}${DIE_CUT}.`,
      `${DIE_CUT}${DIE_CUT}${DIE_CUT}${DIE_CUT}${DIE_CUT}`,
      `${DIE_CUT}${DIE_CUT}k${DIE_CUT}${DIE_CUT}`,
      `${DIE_CUT}${DIE_CUT}${DIE_CUT}${DIE_CUT}${DIE_CUT}`,
      `.${DIE_CUT}${DIE_CUT}${DIE_CUT}.`,
    ]);
  });
});
