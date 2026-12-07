import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  addMonthsToMonth,
  daysBetween,
  isFutureDate,
  isIsoDate,
  isIsoMonth,
  isValidTimezone,
  monthBounds,
  monthOf,
  todayIn,
} from '../../src/dates';

describe('month helpers', () => {
  it('validates YYYY-MM', () => {
    expect(isIsoMonth('2026-12')).toBe(true);
    expect(isIsoMonth('2026-13')).toBe(false);
    expect(isIsoMonth('2026-1')).toBe(false);
    expect(isIsoMonth('2026-12-01')).toBe(false);
  });

  it('knows month bounds, including leap Februaries', () => {
    expect(monthBounds('2026-12')).toEqual({ first: '2026-12-01', last: '2026-12-31' });
    expect(monthBounds('2028-02')).toEqual({ first: '2028-02-01', last: '2028-02-29' });
    expect(monthOf('2026-12-07')).toBe('2026-12');
  });

  it('shifts months across year boundaries', () => {
    expect(addMonthsToMonth('2026-12', 1)).toBe('2027-01');
    expect(addMonthsToMonth('2026-01', -1)).toBe('2025-12');
    expect(addMonthsToMonth('2026-06', -18)).toBe('2024-12');
  });
});

describe('addDays / addMonths', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('clamps the day when the target month is shorter', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2028-02-29', -12)).toBe('2027-02-28');
    expect(addMonths('2026-12-07', -12)).toBe('2025-12-07');
    expect(addMonths('2026-12-07', -6)).toBe('2026-06-07');
  });
});

describe('isIsoDate', () => {
  it('accepts real calendar dates', () => {
    expect(isIsoDate('2026-12-07')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true); // leap year
  });

  it('rejects malformed or impossible dates', () => {
    for (const bad of [
      '2026-02-30',
      '2025-02-29',
      '2026-13-01',
      '2026-1-01',
      '26-01-01',
      'today',
      '',
    ]) {
      expect(isIsoDate(bad), bad).toBe(false);
    }
  });
});

describe('todayIn', () => {
  // 2026-12-07 03:30 UTC — still Dec 6 in Los Angeles, already Dec 7 in Tokyo.
  const instant = new Date('2026-12-07T03:30:00Z');

  it('uses the timezone’s calendar date', () => {
    expect(todayIn('UTC', instant)).toBe('2026-12-07');
    expect(todayIn('America/Los_Angeles', instant)).toBe('2026-12-06');
    expect(todayIn('Asia/Tokyo', instant)).toBe('2026-12-07');
  });

  it('falls back to UTC for an unknown timezone', () => {
    expect(todayIn('Not/AZone', instant)).toBe('2026-12-07');
  });
});

describe('isFutureDate', () => {
  const instant = new Date('2026-12-07T03:30:00Z');

  it('blocks dates after today in the user’s timezone', () => {
    expect(isFutureDate('2026-12-07', 'America/Los_Angeles', instant)).toBe(true);
    expect(isFutureDate('2026-12-06', 'America/Los_Angeles', instant)).toBe(false);
    expect(isFutureDate('2026-12-07', 'UTC', instant)).toBe(false);
  });
});

describe('isValidTimezone', () => {
  it('knows IANA zones', () => {
    expect(isValidTimezone('Europe/London')).toBe(true);
    expect(isValidTimezone('Mars/Olympus')).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts whole days across months and DST changes', () => {
    expect(daysBetween('2026-12-03', '2026-12-07')).toBe(4);
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(daysBetween('2026-12-07', '2026-12-03')).toBe(-4);
  });
});
