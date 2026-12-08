import { and, asc, count, eq, gt, gte, lte, min, sql } from 'drizzle-orm';

import { isIsoMonth, monthBounds, monthOf, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, entryTags, journalDays, monthlyRecaps, reframeDetails, tags } from '../db/schema';
import { thinkingTrap } from '../ai/thinking-traps';
import { JournalError } from './errors';
import { gardenFlowers, type GardenFlower } from './garden';
import type { Owner } from './service';
import type { TagCount } from './tags';

/**
 * The monthly recap (plan §3.9): "December so far…" while the month is on, "November in
 * review" after. Every number is computed on request — only the optional AI summary is
 * cached (monthly_recaps), with the entry count it covered so a refresh can be offered.
 */

export interface RecapSummary {
  text: string;
  provider: string;
  model: string;
  generatedAt: string;
  /** New entries were written since it was generated. */
  stale: boolean;
}

export interface MonthRecap {
  month: IsoMonth;
  today: IsoDate;
  /** The month is still going (a live "so far" recap). */
  current: boolean;
  daysInMonth: number;
  daysWritten: number;
  gratitudeCount: number;
  reframeCount: number;
  completeReframes: number;
  entryCount: number;
  averageMood: number | null;
  /** Day-of-month → day mood, for the mood line. */
  moodLine: { day: number; mood: number }[];
  flowers: GardenFlower[];
  topTags: TagCount[];
  /** Words that keep coming up in gratitude entries. */
  themes: string[];
  averageLift: number | null;
  topTraps: { id: string; name: string; count: number }[];
  summary: RecapSummary | null;
  /** The month's first and last written days, and the next written day after it. */
  firstDate: IsoDate | null;
  lastDate: IsoDate | null;
  nextDate: IsoDate | null;
}

const STOPWORDS = new Set(
  `a about above after again all also am an and any are as at be because been before being
  below between both but by can could did do does doing down during each even ever every few
  for from further get got had has have having he her here hers him his how i if in into is it
  its itself just like made make me more most my myself no nor not now of off on once only or
  other our ours out over own really same she should so some still such than that the their
  them then there these they this those through to too today under until up very was we were
  what when where which while who whom why will with would you your yours yourself thing things
  little lot lots much many day days time felt feel feeling way went going gone came come really
  thank thanks grateful glad happy`
    .split(/\s+/)
    .filter(Boolean),
);

/** Words that come up in more than one gratitude entry (or the most common ones, if few). */
export function gratitudeThemes(texts: string[], limit = 6): string[] {
  const counts = new Map<string, number>();
  for (const text of texts) {
    const words = new Set(
      (text.toLowerCase().match(/[\p{L}']+/gu) ?? [])
        .map((w) => w.replace(/'s$|’s$/, '').replace(/^'+|'+$/g, ''))
        .filter((w) => w.length >= 3 && !STOPWORDS.has(w)),
    );
    for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const repeated = ranked.filter(([, n]) => n >= 2);
  return (repeated.length >= 3 ? repeated : ranked).slice(0, limit).map(([w]) => w);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function assertRecapMonth(month: string, today: IsoDate): asserts month is IsoMonth {
  if (!isIsoMonth(month)) throw new JournalError('invalid_date', 'That isn’t a valid month.');
  if (month > monthOf(today)) {
    throw new JournalError('future_date', 'That month hasn’t happened yet.');
  }
}

/** Everything written in a month, for the recap and its AI summary. */
export async function monthEntries(owner: Owner, month: IsoMonth) {
  const { first, last } = monthBounds(month);
  return getDb()
    .select({
      entryId: entries.id,
      date: journalDays.date,
      type: entries.type,
      body: entries.body,
      moodRating: entries.moodRating,
      thought: reframeDetails.automaticThought,
      reframe: reframeDetails.finalReframe,
      moodBefore: reframeDetails.moodBefore,
      moodAfter: reframeDetails.moodAfter,
      status: reframeDetails.status,
      traps: reframeDetails.thinkingTraps,
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        gte(journalDays.date, first),
        lte(journalDays.date, last),
      ),
    )
    .orderBy(asc(journalDays.date), asc(entries.type), asc(entries.position));
}

export async function getMonthRecap(owner: Owner, month: string): Promise<MonthRecap> {
  const today = todayIn(owner.timezone);
  assertRecapMonth(month, today);
  const { first, last } = monthBounds(month);
  const db = getDb();

  const [rows, flowers, tagRows, [next], [cached]] = await Promise.all([
    monthEntries(owner, month),
    gardenFlowers(owner, { from: first, to: last }),
    db
      .select({ name: tags.name, count: count() })
      .from(entryTags)
      .innerJoin(tags, eq(tags.id, entryTags.tagId))
      .innerJoin(entries, eq(entries.id, entryTags.entryId))
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .where(
        and(
          eq(journalDays.userId, owner.id),
          gte(journalDays.date, first),
          lte(journalDays.date, last),
        ),
      )
      .groupBy(tags.name)
      .orderBy(sql`count(*) desc`, asc(tags.name))
      .limit(6),
    db
      .select({ date: min(journalDays.date) })
      .from(journalDays)
      .where(
        and(
          eq(journalDays.userId, owner.id),
          gt(journalDays.date, last),
          lte(journalDays.date, today),
        ),
      ),
    db
      .select()
      .from(monthlyRecaps)
      .where(and(eq(monthlyRecaps.userId, owner.id), eq(monthlyRecaps.yearMonth, month))),
  ]);

  const gratitude = rows.filter((r) => r.type === 'gratitude');
  const reframes = rows.filter((r) => r.type === 'reframe');
  const lifts = reframes
    .filter((r) => r.moodBefore !== null && r.moodAfter !== null)
    .map((r) => r.moodAfter! - r.moodBefore!);
  const moods = flowers.filter((f) => f.mood !== null).map((f) => f.mood!);
  const trapCounts = new Map<string, number>();
  for (const r of reframes)
    for (const t of r.traps ?? []) trapCounts.set(t, (trapCounts.get(t) ?? 0) + 1);

  return {
    month,
    today,
    current: month === monthOf(today),
    daysInMonth: Number(last.slice(8, 10)),
    daysWritten: flowers.length,
    gratitudeCount: gratitude.length,
    reframeCount: reframes.length,
    completeReframes: reframes.filter((r) => r.status === 'complete').length,
    entryCount: rows.length,
    averageMood: moods.length ? round1(moods.reduce((a, b) => a + b, 0) / moods.length) : null,
    moodLine: flowers
      .filter((f) => f.mood !== null)
      .map((f) => ({ day: Number(f.date.slice(8, 10)), mood: f.mood! })),
    flowers,
    topTags: tagRows.map((t) => ({ name: t.name, count: Number(t.count) })),
    themes: gratitudeThemes(gratitude.map((g) => g.body)),
    averageLift: lifts.length ? round1(lifts.reduce((a, b) => a + b, 0) / lifts.length) : null,
    topTraps: [...trapCounts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, n]) => ({ id, name: thinkingTrap(id)?.name ?? id, count: n })),
    summary: cached
      ? {
          text: cached.aiSummary,
          provider: cached.aiProvider,
          model: cached.aiModel,
          generatedAt: cached.generatedAt.toISOString(),
          stale: rows.length > cached.entryCountAtGeneration,
        }
      : null,
    firstDate: flowers[0]?.date ?? null,
    lastDate: flowers.at(-1)?.date ?? null,
    nextDate: next?.date ?? null,
  };
}

/** Keeps a freshly written AI summary for the month. */
export async function saveRecapSummary(
  owner: Owner,
  month: IsoMonth,
  summary: { text: string; provider: string; model: string; entryCount: number },
): Promise<void> {
  const values = {
    userId: owner.id,
    yearMonth: month,
    aiSummary: summary.text,
    aiProvider: summary.provider,
    aiModel: summary.model,
    entryCountAtGeneration: summary.entryCount,
    generatedAt: new Date(),
  };
  await getDb()
    .insert(monthlyRecaps)
    .values(values)
    .onConflictDoUpdate({ target: [monthlyRecaps.userId, monthlyRecaps.yearMonth], set: values });
}
