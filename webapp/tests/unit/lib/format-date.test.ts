import { describe, expect, it } from 'vitest';

import { formatLongDate, formatShortDate, relativeDay } from '@/lib/format-date';

describe('formatLongDate', () => {
  it('omits the year within the current year', () => {
    expect(formatLongDate('2026-12-03', '2026-12-07')).toBe('Thursday, December 3');
  });

  it('adds the year for other years', () => {
    expect(formatLongDate('2025-12-03', '2026-12-07')).toBe('Wednesday, December 3, 2025');
  });

  it('never shifts the day (calendar dates, not instants)', () => {
    expect(formatShortDate('2026-01-01', '2026-06-01')).toBe('Thu, Jan 1');
  });
});

describe('relativeDay', () => {
  it.each([
    ['2026-12-07', 'Today'],
    ['2026-12-06', 'Yesterday'],
    ['2026-12-03', '4 days ago'],
    ['2026-11-16', '3 weeks ago'],
    ['2026-08-01', '4 months ago'],
    ['2025-12-07', 'a year ago'],
    ['2023-12-07', '3 years ago'],
  ])('%s → %s', (date, label) => {
    expect(relativeDay(date, '2026-12-07')).toBe(label);
  });
});
