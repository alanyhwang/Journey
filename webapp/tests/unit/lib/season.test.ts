import { describe, expect, it } from 'vitest';

import { mixHex, monthPositionOf, seasonBlend } from '@/lib/season';

describe('seasonBlend', () => {
  it('is pure winter in January', () => {
    const b = seasonBlend(0);
    expect(b.weights.winter).toBeCloseTo(1);
    expect(b.weights.spring).toBeCloseTo(0);
  });

  it('blends February as ⅔ winter + ⅓ spring (plan §4.2)', () => {
    const { weights } = seasonBlend(1);
    expect(weights.winter).toBeCloseTo(2 / 3);
    expect(weights.spring).toBeCloseTo(1 / 3);
  });

  it('blends December as ⅓ autumn + ⅔ winter', () => {
    const { from, to, weights } = seasonBlend(11);
    expect([from, to]).toEqual(['autumn', 'winter']);
    expect(weights.autumn).toBeCloseTo(1 / 3);
    expect(weights.winter).toBeCloseTo(2 / 3);
  });

  it('hits each season peak', () => {
    expect(seasonBlend(3).weights.spring).toBeCloseTo(1);
    expect(seasonBlend(6).weights.summer).toBeCloseTo(1);
    expect(seasonBlend(9).weights.autumn).toBeCloseTo(1);
  });

  it('weights always sum to 1', () => {
    for (let m = 0; m < 12; m += 0.25) {
      const sum = Object.values(seasonBlend(m).weights).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1);
    }
  });

  it('flips seasons for the southern hemisphere', () => {
    expect(seasonBlend(6, 'southern').weights.winter).toBeCloseTo(1); // July
    expect(seasonBlend(0, 'southern').weights.summer).toBeCloseTo(1); // January
  });

  it('wraps out-of-range positions', () => {
    expect(seasonBlend(12).weights).toEqual(seasonBlend(0).weights);
    expect(seasonBlend(-1).weights.autumn).toBeCloseTo(1 / 3);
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
