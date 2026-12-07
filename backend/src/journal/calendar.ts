import { and, asc, count, eq, gte, lte, max } from 'drizzle-orm';

import { isIsoMonth, monthBounds, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { JournalError } from './errors';
import { dayMood, type MoodSource } from './mood';
import type { Owner } from './service';

/** One written day on the calendar (plan §3.2: a flower whose colour/size reflects the mood). */
export interface CalendarDay {
  date: IsoDate;
  dayMood: number | null;
  gratitudeCount: number;
  reframeCount: number;
}

export interface MonthView {
  month: IsoMonth;
  today: IsoDate;
  /** Only days that have entries, in date order. */
  days: CalendarDay[];
}

/** Written days of a month with their day mood, for the calendar. */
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

  const byDate = new Map<IsoDate, MoodSource[]>();
  for (const row of rows) {
    const list = byDate.get(row.date) ?? [];
    list.push({
      type: row.type,
      moodRating: row.moodRating,
      reframe: { moodBefore: row.moodBefore, moodAfter: row.moodAfter },
    });
    byDate.set(row.date, list);
  }

  return {
    month,
    today: todayIn(owner.timezone),
    days: [...byDate].map(([date, list]) => ({
      date,
      dayMood: dayMood(list),
      gratitudeCount: list.filter((e) => e.type === 'gratitude').length,
      reframeCount: list.filter((e) => e.type === 'reframe').length,
    })),
  };
}

export interface LastWritten {
  /** When the user last wrote or edited anything (an instant), or null for a new journal. */
  lastWrittenAt: string | null;
  /** That moment as a calendar date in the user's timezone. */
  lastWrittenOn: IsoDate | null;
  entryCount: number;
}

/**
 * For the welcome-back reminder (plan §3.1). Based on when the user last *wrote*, not the
 * date an entry is filed under, so backfilling an old day counts as journalling today.
 */
export async function getLastWritten(owner: Owner): Promise<LastWritten> {
  const [row] = await getDb()
    .select({ lastAt: max(entries.updatedAt), n: count(entries.id) })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(eq(journalDays.userId, owner.id));

  const lastAt = row?.lastAt ? new Date(row.lastAt) : null;
  return {
    lastWrittenAt: lastAt ? lastAt.toISOString() : null,
    lastWrittenOn: lastAt ? todayIn(owner.timezone, lastAt) : null,
    entryCount: Number(row?.n ?? 0),
  };
}
