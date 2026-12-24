export type IsoDate = string;

const MS_PER_DAY = 86_400_000;
const DATE_FORMAT_LOCALE_YYYY_MM_DD = 'en-CA';
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const isSupportedYear = (year: number) => year >= 1900 && year <= 9999;

export function isIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  if (!isSupportedYear(year)) return false;
  const normalised = new Date(Date.UTC(year, month - 1, day));
  return (
    normalised.getUTCFullYear() === year &&
    normalised.getUTCMonth() === month - 1 &&
    normalised.getUTCDate() === day
  );
}

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function todayIn(timeZone: string, now: Date = new Date()): IsoDate {
  const tz = isValidTimezone(timeZone) ? timeZone : 'UTC';
  return new Intl.DateTimeFormat(DATE_FORMAT_LOCALE_YYYY_MM_DD, {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isFutureDate(date: IsoDate, timeZone: string, now: Date = new Date()): boolean {
  return date > todayIn(timeZone, now);
}

function yearMonthDay(date: IsoDate): [number, number, number] {
  return date.split('-').map(Number) as [number, number, number];
}

function utcTimeOf(date: IsoDate): number {
  const [year, month, day] = yearMonthDay(date);
  return Date.UTC(year, month - 1, day);
}

export function daysBetween(a: IsoDate, b: IsoDate): number {
  return Math.round((utcTimeOf(b) - utcTimeOf(a)) / MS_PER_DAY);
}

export type IsoMonth = string;

const ISO_MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isIsoMonth(value: string): value is IsoMonth {
  const match = ISO_MONTH.exec(value);
  return match !== null && isSupportedYear(Number(match[1]));
}

function toIsoDate(year: number, month: number, day: number): IsoDate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const [year, month, day] = yearMonthDay(date);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return toIsoDate(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
}

export function addMonths(date: IsoDate, months: number): IsoDate {
  const [year, month, day] = yearMonthDay(date);
  const monthsSinceYearZero = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(monthsSinceYearZero / 12);
  const targetMonth = (monthsSinceYearZero % 12) + 1;
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return toIsoDate(targetYear, targetMonth, clampedDay);
}

export function monthOf(date: IsoDate): IsoMonth {
  return date.slice(0, 7);
}

export function addMonthsToMonth(month: IsoMonth, months: number): IsoMonth {
  return monthOf(addMonths(`${month}-01`, months));
}

export function monthBounds(month: IsoMonth): { first: IsoDate; last: IsoDate } {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return {
    first: toIsoDate(year, monthNumber, 1),
    last: toIsoDate(year, monthNumber, daysInMonth(year, monthNumber)),
  };
}
