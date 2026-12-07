import { describe, expect, it } from 'vitest';

import {
  BLEND_HALF_WIDTH,
  dominantSeason,
  mixHex,
  monthPositionOf,
  seasonBlend,
  SEASONS,
  type Season,
} from '@/lib/season';

describe('seasonBlend', () => {
  it('shows each calendar season in full for all of its months', () => {
    const months: [number, Season][] = [
      [11.5, 'winter'], // mid-December
      [0.5, 'winter'],
      [1.5, 'winter'], // February: no spring mixed in
      [2.5, 'spring'],
      [4.5, 'spring'],
      [5.5, 'summer'],
      [7.5, 'summer'],
      [8.5, 'autumn'],
      [10.5, 'autumn'], // November: no winter mixed in
    ];
    for (const [position, season] of months) {
      expect(seasonBlend(position).weights[season], `position ${position}`).toBe(1);
    }
  });

  it('blends only in the few days around a change of season', () => {
    expect(seasonBlend(2).weights).toEqual({ winter: 0.5, spring: 0.5, summer: 0, autumn: 0 });
    expect(seasonBlend(2 - BLEND_HALF_WIDTH / 2).weights.winter).toBeCloseTo(0.75);
    expect(seasonBlend(2 + BLEND_HALF_WIDTH / 2).weights.spring).toBeCloseTo(0.75);
    expect(seasonBlend(2 - BLEND_HALF_WIDTH - 0.01).weights.winter).toBe(1);
    expect(seasonBlend(2 + BLEND_HALF_WIDTH + 0.01).weights.spring).toBe(1);
    const { from, to } = seasonBlend(11);
    expect([from, to]).toEqual(['autumn', 'winter']); // Dec 1
  });

  it('is continuous and always sums to 1', () => {
    for (let m = 0; m < 12; m += 0.01) {
      const here = seasonBlend(m).weights;
      const sum = Object.values(here).reduce((x, y) => x + y, 0);
      expect(sum).toBeCloseTo(1);
      const next = seasonBlend(m + 0.01).weights;
      for (const s of SEASONS) expect(Math.abs(next[s] - here[s])).toBeLessThan(0.06);
    }
  });

  it('flips seasons for the southern hemisphere', () => {
    expect(seasonBlend(6.5, 'southern').weights.winter).toBe(1); // July
    expect(seasonBlend(0.5, 'southern').weights.summer).toBe(1); // January
  });

  it('wraps out-of-range positions', () => {
    expect(seasonBlend(12.5).weights).toEqual(seasonBlend(0.5).weights);
    expect(seasonBlend(-0.5).weights.winter).toBe(1); // mid-December
  });

  it('names the season in charge', () => {
    expect(dominantSeason(seasonBlend(10.5).weights)).toBe('autumn');
    expect(dominantSeason(seasonBlend(11.05).weights)).toBe('winter');
    expect(dominantSeason({ winter: 0.5, spring: 0.5, summer: 0, autumn: 0 })).toBe('winter');
  });
});

describe('monthPositionOf', () => {
  it('adds day-level precision within the month', () => {
    expect(monthPositionOf(new Date(2026, 2, 1))).toBeCloseTo(2);
    expect(monthPositionOf(new Date(2026, 2, 31))).toBeCloseTo(2 + 30 / 31);
  });
});

describe('mixHex', () => {
  it('returns the endpoints at t = 0 and t = 1', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
  });

  it('interpolates per channel', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#ff9a3c', '#ffffff', 0)).toBe('#ff9a3c');
  });
});
