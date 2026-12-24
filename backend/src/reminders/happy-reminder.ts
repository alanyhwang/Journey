import { and, desc, eq, gt, inArray, lt } from 'drizzle-orm';

import { todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, resurfaced, settings } from '../db/schema';
import type { Owner } from '../users/owner';
import {
  anniversarySpan,
  chooseReminder,
  type AnniversarySpan,
  type ReminderCandidate,
} from './choose';

export interface HappyReminderView {
  entryId: string;
  date: IsoDate;
  body: string;
  moodRating: number | null;
  kind: 'on_this_day' | 'reminder';
  span: AnniversarySpan | null;
}

const SAME_REMINDER_ON_RELOAD_MS = 10 * 60 * 1000;
const REPEAT_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

const candidateColumns = {
  entryId: entries.id,
  date: journalDays.date,
  body: entries.body,
  moodRating: entries.moodRating,
};

function shownAsReminderWithin(owner: Owner, windowMs: number) {
  return and(
    eq(resurfaced.userId, owner.id),
    inArray(resurfaced.source, ['reminder', 'on_this_day']),
    gt(resurfaced.shownAt, new Date(Date.now() - windowMs)),
  );
}

async function areRemindersEnabled(owner: Owner): Promise<boolean> {
  const [preference] = await getDb()
    .select({ enabled: settings.happyRemindersEnabled })
    .from(settings)
    .where(eq(settings.userId, owner.id))
    .limit(1);
  return preference?.enabled ?? true;
}

async function findJustShownReminder(
  owner: Owner,
  today: IsoDate,
): Promise<HappyReminderView | null> {
  const [shown] = await getDb()
    .select({ ...candidateColumns, source: resurfaced.source })
    .from(resurfaced)
    .innerJoin(entries, eq(entries.id, resurfaced.entryId))
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(shownAsReminderWithin(owner, SAME_REMINDER_ON_RELOAD_MS))
    .orderBy(desc(resurfaced.shownAt))
    .limit(1);
  if (!shown || shown.date >= today) return null;

  const { source, ...candidate } = shown;
  const span = source === 'on_this_day' ? anniversarySpan(candidate.date, today) : null;
  return { ...candidate, kind: span ? 'on_this_day' : 'reminder', span };
}

async function findRecentlyShownIds(owner: Owner): Promise<Set<string>> {
  const shown = await getDb()
    .select({ entryId: resurfaced.entryId })
    .from(resurfaced)
    .where(shownAsReminderWithin(owner, REPEAT_AFTER_MS));
  return new Set(shown.map(({ entryId }) => entryId));
}

async function findPastGratitudes(owner: Owner, today: IsoDate): Promise<ReminderCandidate[]> {
  return getDb()
    .select(candidateColumns)
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        eq(entries.type, 'gratitude'),
        lt(journalDays.date, today),
      ),
    );
}

export async function pickHappyReminder(owner: Owner): Promise<HappyReminderView | null> {
  if (!(await areRemindersEnabled(owner))) return null;

  const today = todayIn(owner.timezone);
  const justShown = await findJustShownReminder(owner, today);
  if (justShown) return justShown;

  const recentlyShown = await findRecentlyShownIds(owner);
  const pick = chooseReminder(await findPastGratitudes(owner, today), today, recentlyShown);
  if (!pick) return null;

  await getDb().insert(resurfaced).values({
    userId: owner.id,
    entryId: pick.candidate.entryId,
    source: pick.kind,
  });
  return {
    ...pick.candidate,
    kind: pick.kind,
    span: pick.kind === 'on_this_day' ? pick.span : null,
  };
}
