import { describe, expect, it } from 'vitest';

import {
  filtersFromParams,
  hasFilters,
  moodRangeFilters,
  moodRangeOf,
  searchUrl,
} from '@/lib/search-filters';

describe('search filters', () => {
  it('survive a round trip through the URL', () => {
    const filters = filtersFromParams({
      q: 'snow',
      type: 'reframe',
      tag: 'family',
      moodMin: '0',
      moodMax: '1',
      season: 'winter',
      from: '2026-01-01',
      to: '2026-02-01',
    });
    const url = new URL(searchUrl(filters), 'http://localhost');
    expect(filtersFromParams(Object.fromEntries(url.searchParams))).toEqual(filters);
    expect(hasFilters(filters)).toBe(true);
  });

  it('ignore values that are not valid', () => {
    const filters = filtersFromParams({ type: 'poem', season: 'monsoon', moodMin: '9' });
    expect(hasFilters(filters)).toBe(false);
    expect(searchUrl(filters)).toBe('/search');
  });

  it('translate between a mood range and its bounds', () => {
    expect(moodRangeFilters('0-1')).toEqual({ moodMin: 0, moodMax: 1 });
    expect(moodRangeFilters('')).toEqual({ moodMin: null, moodMax: null });
    expect(moodRangeOf(filtersFromParams({ moodMin: '4' }))).toBe('4-5');
  });
});
