import { daysBetween, type IsoDate } from '@journey/backend/shared';

/** Formats journal dates. Dates are calendar dates, so format them in UTC to avoid shifts. */
function asUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** "Tuesday, December 3" — adds the year when it isn't the current one. */
export function formatLongDate(date: IsoDate, today: IsoDate): string {
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(asUtc(date));
}

/** "Tue, Dec 3" (+ year when different). */
export function formatShortDate(date: IsoDate, today: IsoDate): string {
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(asUtc(date));
}

/** "Today", "Yesterday", "3 days ago", "2 weeks ago", "4 months ago", "a year ago"… */
export function relativeDay(date: IsoDate, today: IsoDate): string {
  const days = daysBetween(date, today);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `${Math.round(days / 30)} months ago`;
  const years = Math.round(days / 365);
  return years === 1 ? 'a year ago' : `${years} years ago`;
}
