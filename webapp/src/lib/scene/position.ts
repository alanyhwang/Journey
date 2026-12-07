import { daysInMonth, type IsoDate, type IsoMonth } from '@journey/backend/shared';

/**
 * Where a date or month sits in the year, as a fractional 0-based month — the meadow's
 * season position (plan §4.2). Calendar dates only (no timezones involved).
 */

/** Day-level precision: Mar 1 → 2.0, Mar 31 → ~2.97. */
export function positionOfDate(date: IsoDate): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return m - 1 + (d - 1) / daysInMonth(y, m);
}

/** A month as a whole is represented by its middle. */
export function positionOfMonth(month: IsoMonth): number {
  return Number(month.slice(5, 7)) - 1 + 0.5;
}
