import { and, eq } from 'drizzle-orm';

import { addDays, todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { THINKING_TRAPS, type ThinkingTrapId } from '../ai/thinking-traps';
import type { Owner } from './service';

/**
 * Thinking-trap insights (plan §3.10): which traps you notice most, how that's changing, a
 * gentle explanation of each, and your own best reframes for each as a personal reference.
 */

export interface BestReframe {
  entryId: string;
  date: IsoDate;
  thought: string;
  reframe: string;
  /** Mood after − before, when both were rated. */
  lift: number | null;
}

export interface TrapInsight {
  id: ThinkingTrapId;
  name: string;
  hint: string;
  example: string;
  count: number;
  /** In the last 90 days, and the 90 days before that. */
  recent: number;
  earlier: number;
  best: BestReframe[];
}

export interface InsightsView {
  today: IsoDate;
  reframes: number;
  completeReframes: number;
  /** Average mood lift over reframes rated before and after, or null. */
  averageLift: number | null;
  /** Traps you've noticed, most often first. */
  noticed: TrapInsight[];
  /** The rest, for reference. */
  others: TrapInsight[];
  /** Gentle sentences about what's changing. */
  trends: string[];
}

const WINDOW_DAYS = 90;
const BEST = 3;

export interface ReframeForInsight {
  entryId: string;
  date: IsoDate;
  thought: string;
  reframe: string;
  moodBefore: number | null;
  moodAfter: number | null;
  complete: boolean;
  traps: string[];
}

const liftOf = (r: Pick<ReframeForInsight, 'moodBefore' | 'moodAfter'>) =>
  r.moodBefore !== null && r.moodAfter !== null ? r.moodAfter - r.moodBefore : null;

/** The pure part: everything the insights page shows, from the owner's reframes. */
export function buildInsights(rows: ReframeForInsight[], today: IsoDate): InsightsView {
  const recentFrom = addDays(today, -WINDOW_DAYS + 1);
  const earlierFrom = addDays(today, -2 * WINDOW_DAYS + 1);
  const lifts = rows.map(liftOf).filter((l): l is number => l !== null);

  const insights: TrapInsight[] = THINKING_TRAPS.map((trap) => {
    const mine = rows.filter((r) => r.traps.includes(trap.id));
    const best = mine
      .filter((r) => r.complete && r.reframe.trim())
      .sort((a, b) => (liftOf(b) ?? -99) - (liftOf(a) ?? -99) || b.date.localeCompare(a.date))
      .slice(0, BEST)
      .map((r) => ({
        entryId: r.entryId,
        date: r.date,
        thought: r.thought,
        reframe: r.reframe,
        lift: liftOf(r),
      }));
    return {
      id: trap.id,
      name: trap.name,
      hint: trap.hint,
      example: trap.example,
      count: mine.length,
      recent: mine.filter((r) => r.date >= recentFrom).length,
      earlier: mine.filter((r) => r.date >= earlierFrom && r.date < recentFrom).length,
      best,
    };
  });

  const trends: string[] = [];
  for (const t of insights) {
    if (t.earlier >= 2 && t.recent < t.earlier) {
      trends.push(`You’ve caught yourself in ${lower(t.name)} less often lately 🌱`);
    } else if (t.recent >= 2 && t.recent > t.earlier) {
      trends.push(`${t.name} has come up more lately. Noticing it is the first step.`);
    }
  }

  return {
    today,
    reframes: rows.length,
    completeReframes: rows.filter((r) => r.complete).length,
    averageLift:
      lifts.length > 0
        ? Math.round((lifts.reduce((a, b) => a + b, 0) / lifts.length) * 10) / 10
        : null,
    noticed: insights.filter((t) => t.count > 0).sort((a, b) => b.count - a.count),
    others: insights.filter((t) => t.count === 0),
    trends: trends.slice(0, 4),
  };
}

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

export async function getInsights(owner: Owner): Promise<InsightsView> {
  const rows = await getDb()
    .select({
      entryId: entries.id,
      date: journalDays.date,
      thought: reframeDetails.automaticThought,
      reframe: reframeDetails.finalReframe,
      moodBefore: reframeDetails.moodBefore,
      moodAfter: reframeDetails.moodAfter,
      status: reframeDetails.status,
      traps: reframeDetails.thinkingTraps,
    })
    .from(reframeDetails)
    .innerJoin(entries, eq(entries.id, reframeDetails.entryId))
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(and(eq(journalDays.userId, owner.id), eq(entries.type, 'reframe')));
  return buildInsights(
    rows.map((r) => ({ ...r, complete: r.status === 'complete' })),
    todayIn(owner.timezone),
  );
}
