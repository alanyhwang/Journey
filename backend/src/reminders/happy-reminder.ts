import { and, desc, eq, gt, inArray, lt } from 'drizzle-orm';

import { todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, resurfaced, settings } from '../db/schema';
import type { Owner } from '../journal/service';
import { anniversarySpan, chooseReminder, type AnniversarySpan } from './choose';

/** A past gratitude entry to show on the welcome screen (plan §3.8, D25). */
export interface HappyReminderView {
  entryId: string;
  date: IsoDate;
  body: string;
  moodRating: number | null;
  kind: 'on_this_day' | 'reminder';
  /** Set for "on this day" reminders. */
  span: AnniversarySpan | null;
}

/** A reload within this window shows the same reminder instead of a new one. */
const STICKY_MS = 10 * 60 * 1000;
/** Don't repeat an entry shown within this window. */
const REPEAT_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Picks (and records) the happy reminder for this app open — or null when reminders are off
 * or nothing qualifies (e.g. a brand-new journal). Only called by the welcome screen.
 */
export async function pickHappyReminder(owner: Owner): Promise<HappyReminderView | null> {
  const db = getDb();
  const today = todayIn(owner.timezone);
  const now = Date.now();
  const reminderSources = inArray(resurfaced.source, ['reminder', 'on_this_day']);

  const [prefs] = await db
    .select({ enabled: settings.happyRemindersEnabled })
    .from(settings)
    .where(eq(settings.userId, owner.id))
    .limit(1);
  if (prefs && !prefs.enabled) return null;

  // 1. Same reminder again if the page was just reloaded.
  const [recent] = await db
    .select({
      entryId: entries.id,
      date: journalDays.date,
      body: entries.body,
      moodRating: entries.moodRating,
      source: resurfaced.source,
    })
    .from(resurfaced)
    .innerJoin(entries, eq(entries.id, resurfaced.entryId))
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(
      and(
        eq(resurfaced.userId, owner.id),
        reminderSources,
        gt(resurfaced.shownAt, new Date(now - STICKY_MS)),
      ),
    )
    .orderBy(desc(resurfaced.shownAt))
    .limit(1);
  if (recent && recent.date < today) {
    const span = recent.source === 'on_this_day' ? anniversarySpan(recent.date, today) : null;
    return {
      entryId: recent.entryId,
      date: recent.date,
      body: recent.body,
      moodRating: recent.moodRating,
      kind: span ? 'on_this_day' : 'reminder',
      span,
    };
  }

  // 2. Choose a fresh one.
  const shown = await db
    .select({ entryId: resurfaced.entryId })
    .from(resurfaced)
    .where(
      and(
        eq(resurfaced.userId, owner.id),
        reminderSources,
        gt(resurfaced.shownAt, new Date(now - REPEAT_AFTER_MS)),
      ),
    );

  const candidates = await db
    .select({
      entryId: entries.id,
      date: journalDays.date,
      body: entries.body,
      moodRating: entries.moodRating,
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        eq(entries.type, 'gratitude'),
        lt(journalDays.date, today),
      ),
    );

  const pick = chooseReminder(candidates, today, new Set(shown.map((s) => s.entryId)));
  if (!pick) return null;

  await db.insert(resurfaced).values({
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
