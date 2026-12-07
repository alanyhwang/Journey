import { addMonths, type IsoDate } from '../dates';

/**
 * Happy-reminder selection rules (plan §3.8), kept pure so they're easy to test:
 *   1. "On this day": a gratitude entry from exactly 1 year, 6 months or 1 month ago.
 *   2. Otherwise a gratitude entry rated 4–5 flowers.
 *   3. Otherwise any gratitude entry.
 * Entries from today, and entries shown in the last ~30 days, are never picked.
 */

export interface ReminderCandidate {
  entryId: string;
  date: IsoDate;
  body: string;
  moodRating: number | null;
}

export type AnniversarySpan = 'year' | 'half-year' | 'month';

export type ReminderPick =
  | { candidate: ReminderCandidate; kind: 'on_this_day'; span: AnniversarySpan }
  | { candidate: ReminderCandidate; kind: 'reminder' };

export function anniversaryDates(today: IsoDate): [AnniversarySpan, IsoDate][] {
  return [
    ['year', addMonths(today, -12)],
    ['half-year', addMonths(today, -6)],
    ['month', addMonths(today, -1)],
  ];
}

export function anniversarySpan(date: IsoDate, today: IsoDate): AnniversarySpan | null {
  return anniversaryDates(today).find(([, d]) => d === date)?.[0] ?? null;
}

export function chooseReminder(
  candidates: ReminderCandidate[],
  today: IsoDate,
  recentlyShown: ReadonlySet<string>,
  random: () => number = Math.random,
): ReminderPick | null {
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)] as T;
  const eligible = candidates.filter((c) => c.date < today && !recentlyShown.has(c.entryId));

  for (const [span, date] of anniversaryDates(today)) {
    const hits = eligible.filter((c) => c.date === date);
    if (hits.length > 0) return { candidate: pick(hits), kind: 'on_this_day', span };
  }

  const happy = eligible.filter((c) => (c.moodRating ?? 0) >= 4);
  if (happy.length > 0) return { candidate: pick(happy), kind: 'reminder' };
  if (eligible.length > 0) return { candidate: pick(eligible), kind: 'reminder' };
  return null;
}
