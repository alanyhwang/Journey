import { describe, expect, it } from 'vitest';

import { daysBetween, isFutureDate, isIsoDate, isValidTimezone, todayIn } from '../../src/dates';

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
