import { describe, expect, it } from 'vitest';

import { dayMood, entryMood } from '../../../src/journal/mood';

describe('entryMood', () => {
  it('uses the gratitude rating', () => {
    expect(entryMood({ type: 'gratitude', moodRating: 4 })).toBe(4);
  });

  it('prefers a reframe’s “after” rating, falling back to “before”', () => {
    expect(
      entryMood({ type: 'reframe', moodRating: null, reframe: { moodBefore: 2, moodAfter: 4 } }),
    ).toBe(4);
    expect(
      entryMood({ type: 'reframe', moodRating: null, reframe: { moodBefore: 2, moodAfter: null } }),
    ).toBe(2);
    expect(entryMood({ type: 'reframe', moodRating: null, reframe: null })).toBeNull();
  });
});

describe('dayMood', () => {
  it('averages rated entries and ignores unrated ones', () => {
    expect(
      dayMood([
        { type: 'gratitude', moodRating: 5 },
        { type: 'gratitude', moodRating: null },
        { type: 'reframe', moodRating: null, reframe: { moodBefore: 1, moodAfter: 3 } },
      ]),
    ).toBe(4);
  });

  it('rounds to one decimal', () => {
    expect(
      dayMood([
        { type: 'gratitude', moodRating: 5 },
        { type: 'gratitude', moodRating: 4 },
        { type: 'gratitude', moodRating: 4 },
      ]),
    ).toBe(4.3);
  });

  it('is null when nothing is rated', () => {
    expect(dayMood([])).toBeNull();
    expect(dayMood([{ type: 'gratitude', moodRating: null }])).toBeNull();
  });
});
