import { describe, expect, it } from 'vitest';

import { STICKER_SLUGS } from '../../../src/decorations/catalog';
import { flowerKind } from '../../../src/journal/garden';
import { chooseSunshine, sunshineWeight } from '../../../src/reminders/sunshine';
import {
  metRules,
  REWARD_RULES,
  seasonOfMonth,
  STARTER_STICKERS,
} from '../../../src/rewards/rules';

describe('reward rules', () => {
  it('give every sticker exactly one way in: a starter or a single milestone', () => {
    const fromRules = REWARD_RULES.map((r) => r.sticker);
    expect(new Set(fromRules).size).toBe(fromRules.length);
    for (const s of fromRules) expect(STARTER_STICKERS).not.toContain(s);
    expect(new Set([...fromRules, ...STARTER_STICKERS])).toEqual(new Set(STICKER_SLUGS));
  });

  it('are met once a stat reaches its threshold', () => {
    expect(metRules({}).map((r) => r.id)).toEqual([]);
    const ids = metRules({ entries: 1, gratitude: 10, 'interaction:pet_cat': 9 }).map((r) => r.id);
    expect(ids).toContain('first-entry');
    expect(ids).toContain('ten-gratitudes');
    expect(ids).not.toContain('pet-cat');
  });

  it('know the seasons in both hemispheres', () => {
    expect(seasonOfMonth(12, 'northern')).toBe('winter');
    expect(seasonOfMonth(4, 'northern')).toBe('spring');
    expect(seasonOfMonth(7, 'northern')).toBe('summer');
    expect(seasonOfMonth(10, 'northern')).toBe('autumn');
    expect(seasonOfMonth(12, 'southern')).toBe('summer');
    expect(seasonOfMonth(7, 'southern')).toBe('winter');
  });
});

describe('sunshine jar', () => {
  const c = (entryId: string, mood: number | null) => ({ entryId, mood });

  it('favours happier notes', () => {
    expect(sunshineWeight(5)).toBeGreaterThan(sunshineWeight(2));
    expect(sunshineWeight(null)).toBeGreaterThan(sunshineWeight(0));
    // random() just under 1 lands on the last, heaviest slice.
    expect(chooseSunshine([c('a', 0), c('b', 5)], new Set(), () => 0.99)?.entryId).toBe('b');
    expect(chooseSunshine([c('a', 0), c('b', 5)], new Set(), () => 0)?.entryId).toBe('a');
  });

  it('skips recently shown notes unless nothing else is left', () => {
    expect(chooseSunshine([c('a', 5), c('b', 1)], new Set(['a']), () => 0.99)?.entryId).toBe('b');
    expect(chooseSunshine([c('a', 5)], new Set(['a']))?.entryId).toBe('a');
    expect(chooseSunshine([], new Set())).toBeNull();
  });
});

describe('mood garden flowers', () => {
  it('grow from the day’s entries and mood', () => {
    expect(flowerKind({ gratitude: 2, reframes: 0, completeReframes: 0 }, 5)).toBe('sunflower');
    expect(flowerKind({ gratitude: 1, reframes: 0, completeReframes: 0 }, null)).toBe('daisy');
    expect(flowerKind({ gratitude: 0, reframes: 1, completeReframes: 0 }, 2)).toBe('sprout');
    expect(flowerKind({ gratitude: 0, reframes: 2, completeReframes: 1 }, 2)).toBe('bloom');
  });
});
