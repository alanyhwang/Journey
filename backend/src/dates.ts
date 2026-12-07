/**
 * Calendar-date helpers. Journal dates are plain user-local calendar dates ("YYYY-MM-DD"),
 * never instants, so "today" always depends on the user's timezone (plan §11).
 * ISO date strings compare correctly as strings, which the helpers below rely on.
 */

export type IsoDate = string;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30, 2026-13-01, …). */
export function isIsoDate(value: string): value is IsoDate {
  const m = ISO_DATE.exec(value);
  if (!m) return false;
  const [, y, mo, d] = m.map(Number) as [number, number, number, number];
  if (y < 1900 || y > 9999) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** True when `tz` is a timezone the runtime understands (e.g. "Europe/London"). */
export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date in `timeZone` at instant `now` (defaults to now). Falls back to UTC. */
export function todayIn(timeZone: string, now: Date = new Date()): IsoDate {
  const tz = isValidTimezone(timeZone) ? timeZone : 'UTC';
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when `date` is after today in `timeZone` (journal entries can't be written for the future). */
export function isFutureDate(date: IsoDate, timeZone: string, now: Date = new Date()): boolean {
  return date > todayIn(timeZone, now);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: IsoDate, b: IsoDate): number {
  const toUtc = (s: IsoDate) => {
    const [y, m, d] = s.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}
