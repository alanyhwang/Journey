import { describe, expect, it } from 'vitest';

import { gratitudeFrom, isLowMood, unvalidatedReframeFrom } from '@/lib/entry-form';
import { describeImport } from '@/lib/import-summary';
import { normaliseTag } from '@/lib/tags';

function form(values: [string, string][]) {
  const data = new FormData();
  for (const [key, value] of values) data.append(key, value);
  return data;
}

describe('entry forms', () => {
  it('reads an unrated gratitude entry with several tags', () => {
    const data = form([
      ['body', 'Snow'],
      ['moodRating', ''],
      ['tags', 'cozy'],
      ['tags', 'family'],
    ]);
    expect(gratitudeFrom(data)).toEqual({
      body: 'Snow',
      moodRating: null,
      tags: ['cozy', 'family'],
    });
  });

  it('treats a damaged AI transcript as no transcript', () => {
    const reframe = unvalidatedReframeFrom(form([['aiTranscript', '{oops']]));
    expect(reframe.aiTranscript).toBeNull();
    expect(reframe.aiProvider).toBeNull();
  });

  it('counts a mood of zero to two flowers as low, and no rating as not low', () => {
    expect([0, 2, 3, null].map(isLowMood)).toEqual([true, true, false, false]);
  });
});

describe('normaliseTag', () => {
  it('matches the rules the server applies', () => {
    expect(normaliseTag(' #Family ')).toBe('family');
    expect(normaliseTag('été_2026')).toBe('été_2026');
    expect(normaliseTag('#')).toBeNull();
    expect(normaliseTag('two words')).toBeNull();
    expect(normaliseTag('a'.repeat(31))).toBeNull();
  });
});

describe('describeImport', () => {
  it('mentions only what happened', () => {
    const summary = { entriesAdded: 1, entriesSkipped: 0, futureSkipped: 0, days: 2 };
    expect(describeImport({ ...summary, decorations: 0 })).toBe('Imported 1 entry on 2 days.');
    expect(describeImport({ ...summary, decorations: 3, entriesSkipped: 4 })).toBe(
      'Imported 1 entry on 2 days and 3 decorations. 4 you already had were left as they are.',
    );
  });
});
