import { and, asc, count, eq, gte, lte, max } from 'drizzle-orm';

import { isIsoMonth, monthBounds, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { JournalError } from '../errors';
import { dayMood } from './mood';
import type { Owner } from '../users/owner';

export interface CalendarDay {
  date: IsoDate;
  dayMood: number | null;
  gratitudeCount: number;
  reframeCount: number;
}

export interface MonthView {
  month: IsoMonth;
  today: IsoDate;
  days: CalendarDay[];
}

export async function getMonthSummary(owner: Owner, month: string): Promise<MonthView> {
  if (!isIsoMonth(month)) throw new JournalError('invalid_date', 'That isn’t a valid month.');
  const { first, last } = monthBounds(month);

  const rows = await getDb()
    .select({
      date: journalDays.date,
      type: entries.type,
      moodRating: entries.moodRating,
      moodBefore: reframeDetails.moodBefore,
      moodAfter: reframeDetails.moodAfter,
    })
    .from(journalDays)
    .innerJoin(entries, eq(entries.journalDayId, journalDays.id))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        gte(journalDays.date, first),
        lte(journalDays.date, last),
      ),
    )
    .orderBy(asc(journalDays.date));

  const entriesByDate = Map.groupBy(rows, (row) => row.date);
  return {
    month,
    today: todayIn(owner.timezone),
    days: [...entriesByDate].map(([date, written]) => ({
      date,
      dayMood: dayMood(written.map((entry) => ({ ...entry, reframe: entry }))),
      gratitudeCount: written.filter((entry) => entry.type === 'gratitude').length,
      reframeCount: written.filter((entry) => entry.type === 'reframe').length,
    })),
  };
}

export interface LastWritten {
  lastWrittenAt: string | null;
  lastWrittenOn: IsoDate | null;
  entryCount: number;
}

export async function getLastWritten(owner: Owner): Promise<LastWritten> {
  const [row] = await getDb()
    .select({ lastAt: max(entries.updatedAt), entryCount: count(entries.id) })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(eq(journalDays.userId, owner.id));

  const lastAt = row?.lastAt ? new Date(row.lastAt) : null;
  return {
    lastWrittenAt: lastAt?.toISOString() ?? null,
    lastWrittenOn: lastAt ? todayIn(owner.timezone, lastAt) : null,
    entryCount: row?.entryCount ?? 0,
  };
}
