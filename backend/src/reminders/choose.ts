import { addMonths, type IsoDate } from '../dates';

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

const HAPPY_MOOD = 4;

export function anniversaryDates(today: IsoDate): [AnniversarySpan, IsoDate][] {
  return [
    ['year', addMonths(today, -12)],
    ['half-year', addMonths(today, -6)],
    ['month', addMonths(today, -1)],
  ];
}

export function anniversarySpan(date: IsoDate, today: IsoDate): AnniversarySpan | null {
  return anniversaryDates(today).find(([, anniversary]) => anniversary === date)?.[0] ?? null;
}

export function chooseReminder(
  candidates: ReminderCandidate[],
  today: IsoDate,
  recentlyShown: ReadonlySet<string>,
  random: () => number = Math.random,
): ReminderPick | null {
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)] as T;
  const eligible = candidates.filter(
    ({ date, entryId }) => date < today && !recentlyShown.has(entryId),
  );

  for (const [span, date] of anniversaryDates(today)) {
    const fromThatDay = eligible.filter((candidate) => candidate.date === date);
    if (fromThatDay.length > 0) {
      return { candidate: pick(fromThatDay), kind: 'on_this_day', span };
    }
  }

  const happy = eligible.filter(({ moodRating }) => (moodRating ?? 0) >= HAPPY_MOOD);
  if (happy.length > 0) return { candidate: pick(happy), kind: 'reminder' };
  if (eligible.length > 0) return { candidate: pick(eligible), kind: 'reminder' };
  return null;
}
