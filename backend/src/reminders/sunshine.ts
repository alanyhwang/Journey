import { and, eq, gt, lt, or } from 'drizzle-orm';

import { todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails, resurfaced } from '../db/schema';
import type { Owner } from '../journal/service';
import { countInteraction } from '../rewards/service';

/**
 * The sunshine jar (plan §3.8): pulls out a past gratitude entry or finished reframe as a
 * folded note. Happier entries come up more often; notes shown recently are skipped.
 */

export interface SunshineNote {
  entryId: string;
  date: IsoDate;
  type: 'gratitude' | 'reframe';
  /** The gratitude, or the reframe's situation. */
  text: string;
  /** For reframes: the thought and the kinder way of seeing it. */
  reframe: { thought: string; reframe: string } | null;
  mood: number | null;
}

export interface SunshineCandidate {
  entryId: string;
  mood: number | null;
}

/** Notes shown from the jar within this window aren't drawn again (if there's anything else). */
const REPEAT_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

/** How likely a note is to come out: gently favours happier days; unrated counts as middling. */
export function sunshineWeight(mood: number | null): number {
  return (Math.min(5, Math.max(0, mood ?? 2.5)) + 1) ** 1.5;
}

/**
 * Picks a candidate, weighted by mood, skipping recently shown ones unless they're all that's
 * left. `random` is injectable for tests.
 */
export function chooseSunshine<T extends SunshineCandidate>(
  candidates: T[],
  recentlyShown: ReadonlySet<string>,
  random: () => number = Math.random,
): T | null {
  const fresh = candidates.filter((c) => !recentlyShown.has(c.entryId));
  const pool = fresh.length > 0 ? fresh : candidates;
  if (pool.length === 0) return null;
  const total = pool.reduce((sum, c) => sum + sunshineWeight(c.mood), 0);
  let r = random() * total;
  for (const c of pool) {
    r -= sunshineWeight(c.mood);
    if (r < 0) return c;
  }
  return pool.at(-1) ?? null;
}

/** Opens the jar: picks, records and returns a note — or null for a journal with no past yet. */
export async function openSunshineJar(owner: Owner): Promise<SunshineNote | null> {
  const db = getDb();
  const today = todayIn(owner.timezone);
  const rows = await db
    .select({
      entryId: entries.id,
      date: journalDays.date,
      type: entries.type,
      text: entries.body,
      moodRating: entries.moodRating,
      thought: reframeDetails.automaticThought,
      reframe: reframeDetails.finalReframe,
      moodAfter: reframeDetails.moodAfter,
      moodBefore: reframeDetails.moodBefore,
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        lt(journalDays.date, today),
        or(eq(entries.type, 'gratitude'), eq(reframeDetails.status, 'complete')),
      ),
    );

  const shown = await db
    .select({ entryId: resurfaced.entryId })
    .from(resurfaced)
    .where(
      and(
        eq(resurfaced.userId, owner.id),
        eq(resurfaced.source, 'jar'),
        gt(resurfaced.shownAt, new Date(Date.now() - REPEAT_AFTER_MS)),
      ),
    );

  const candidates = rows.map((r) => ({
    ...r,
    mood: r.type === 'gratitude' ? r.moodRating : (r.moodAfter ?? r.moodBefore),
  }));
  const pick = chooseSunshine(candidates, new Set(shown.map((s) => s.entryId)));
  await countInteraction(owner, 'sunshine_jar');
  if (!pick) return null;

  await db.insert(resurfaced).values({ userId: owner.id, entryId: pick.entryId, source: 'jar' });
  return {
    entryId: pick.entryId,
    date: pick.date,
    type: pick.type,
    text: pick.text,
    reframe:
      pick.type === 'reframe' ? { thought: pick.thought ?? '', reframe: pick.reframe ?? '' } : null,
    mood: pick.mood,
  };
}
