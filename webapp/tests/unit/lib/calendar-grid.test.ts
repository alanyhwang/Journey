import { describe, expect, it } from 'vitest';

import { buildMonthGrid, formatMonthTitle, moodColor, moodSize } from '@/lib/calendar-grid';

describe('buildMonthGrid', () => {
  it('lays a month out in six Sunday-first weeks', () => {
    // December 2026 starts on a Tuesday and has 31 days.
    const grid = buildMonthGrid('2026-12');
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0]).toEqual([
      null,
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
    expect(grid.flat().filter(Boolean).at(-1)).toBe('2026-12-31');
  });

  it('handles a month that starts on Sunday and a leap February', () => {
    expect(buildMonthGrid('2026-02')[0]?.[0]).toBe('2026-02-01'); // Feb 1 2026 is a Sunday
    expect(buildMonthGrid('2028-02').flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('formatMonthTitle', () => {
  it('names the month and year', () => {
    expect(formatMonthTitle('2026-12')).toBe('December 2026');
    expect(formatMonthTitle('2027-01')).toBe('January 2027');
  });
});

describe('mood flowers', () => {
  it('get warmer and bigger with mood', () => {
    expect(moodColor(5)).toBe('#E58C8A');
    expect(moodColor(1)).toBe('#A9C1DA');
    expect(moodColor(null)).toBe('#9FCB8C');
    expect(moodSize(5)).toBeGreaterThan(moodSize(1));
    expect(moodSize(0)).toBe(24);
    expect(moodSize(5)).toBe(40);
  });
});
