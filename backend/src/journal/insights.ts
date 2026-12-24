import { and, eq } from 'drizzle-orm';

import { addDays, todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { THINKING_TRAPS, type ThinkingTrapId } from '../ai/thinking-traps';
import type { Owner } from '../users/owner';
import { averageToOneDecimal, moodLift } from './mood';

export interface BestReframe {
  entryId: string;
  date: IsoDate;
  thought: string;
  reframe: string;
  lift: number | null;
}

export interface TrapInsight {
  id: ThinkingTrapId;
  name: string;
  hint: string;
  example: string;
  count: number;
  recent: number;
  earlier: number;
  best: BestReframe[];
}

export interface InsightsView {
  today: IsoDate;
  reframes: number;
  completeReframes: number;
  averageLift: number | null;
  noticed: TrapInsight[];
  others: TrapInsight[];
  trends: string[];
}

const WINDOW_DAYS = 90;
const MAX_BEST_REFRAMES = 3;
const MAX_TRENDS = 4;
const LIFT_WHEN_UNRATED = -99;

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

const lowercaseFirst = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

function describeTrend({ name, recent, earlier }: TrapInsight): string | null {
  if (earlier >= 2 && recent < earlier) {
    return `You’ve caught yourself in ${lowercaseFirst(name)} less often lately 🌱`;
  }
  if (recent >= 2 && recent > earlier) {
    return `${name} has come up more lately. Noticing it is the first step.`;
  }
  return null;
}

export function buildInsights(rows: ReframeForInsight[], today: IsoDate): InsightsView {
  const recentFrom = addDays(today, -WINDOW_DAYS + 1);
  const earlierFrom = addDays(today, -2 * WINDOW_DAYS + 1);
  const lifts = rows.map(moodLift).filter((lift) => lift !== null);

  const insights: TrapInsight[] = THINKING_TRAPS.map((trap) => {
    const mine = rows.filter((r) => r.traps.includes(trap.id));
    const best = mine
      .filter((r) => r.complete && r.reframe.trim())
      .sort(
        (a, b) =>
          (moodLift(b) ?? LIFT_WHEN_UNRATED) - (moodLift(a) ?? LIFT_WHEN_UNRATED) ||
          b.date.localeCompare(a.date),
      )
      .slice(0, MAX_BEST_REFRAMES)
      .map((r) => ({
        entryId: r.entryId,
        date: r.date,
        thought: r.thought,
        reframe: r.reframe,
        lift: moodLift(r),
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

  const trends = insights.map(describeTrend).filter((trend) => trend !== null);

  return {
    today,
    reframes: rows.length,
    completeReframes: rows.filter((r) => r.complete).length,
    averageLift: averageToOneDecimal(lifts),
    noticed: insights.filter((t) => t.count > 0).sort((a, b) => b.count - a.count),
    others: insights.filter((t) => t.count === 0),
    trends: trends.slice(0, MAX_TRENDS),
  };
}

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
