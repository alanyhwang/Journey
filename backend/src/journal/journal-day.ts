import { and, asc, eq, gt, lt, lte, max, min } from 'drizzle-orm';

import { todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { listDecorations } from '../decorations/records';
import type { Owner } from '../users/owner';
import { toEntryViews, type EntryRecord } from './entry-records';
import { dayMood } from './mood';
import type { JournalDayView } from './types';
import { assertWritableDate } from './writable-date';

async function findDayId(owner: Owner, date: IsoDate): Promise<string | null> {
  const [day] = await getDb()
    .select({ id: journalDays.id })
    .from(journalDays)
    .where(and(eq(journalDays.userId, owner.id), eq(journalDays.date, date)))
    .limit(1);
  return day?.id ?? null;
}

async function entriesOfDay(dayId: string): Promise<EntryRecord[]> {
  return getDb()
    .select({ entry: entries, reframe: reframeDetails })
    .from(entries)
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(eq(entries.journalDayId, dayId))
    .orderBy(asc(entries.position), asc(entries.createdAt));
}

async function neighbouringDates(owner: Owner, date: IsoDate, today: IsoDate) {
  const db = getDb();
  const ownedByWriter = eq(journalDays.userId, owner.id);
  const [[previous], [next]] = await Promise.all([
    db
      .select({ date: max(journalDays.date) })
      .from(journalDays)
      .where(and(ownedByWriter, lt(journalDays.date, date))),
    db
      .select({ date: min(journalDays.date) })
      .from(journalDays)
      .where(and(ownedByWriter, gt(journalDays.date, date), lte(journalDays.date, today))),
  ]);
  return { previousDate: previous?.date ?? null, nextDate: next?.date ?? null };
}

export async function getJournalDay(owner: Owner, date: string): Promise<JournalDayView> {
  assertWritableDate(date, owner.timezone);
  const today = todayIn(owner.timezone);

  const dayId = await findDayId(owner, date);
  const records = dayId ? await entriesOfDay(dayId) : [];
  const { previousDate, nextDate } = await neighbouringDates(owner, date, today);
  const views = await toEntryViews(getDb(), records);
  const hasEntries = views.length > 0;

  return {
    date,
    today,
    isToday: date === today,
    exists: hasEntries,
    gratitude: views.filter((entry) => entry.type === 'gratitude'),
    reframes: views.filter((entry) => entry.type === 'reframe'),
    dayMood: dayMood(views),
    decorations: dayId && hasEntries ? await listDecorations(getDb(), dayId) : [],
    previousDate,
    nextDate,
  };
}
