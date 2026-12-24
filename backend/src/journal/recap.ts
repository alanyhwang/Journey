import { and, asc, count, eq, gt, gte, lte, min, sql } from 'drizzle-orm';

import { isIsoMonth, monthBounds, monthOf, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, entryTags, journalDays, monthlyRecaps, reframeDetails, tags } from '../db/schema';
import { thinkingTrap } from '../ai/thinking-traps';
import { JournalError } from '../errors';
import { gardenFlowers, type GardenFlower } from './garden';
import type { Owner } from '../users/owner';
import { averageToOneDecimal, moodLift } from './mood';
import type { TagCount } from './tags';

export interface RecapSummary {
  text: string;
  provider: string;
  model: string;
  generatedAt: string;
  stale: boolean;
}

export interface MonthRecap {
  month: IsoMonth;
  today: IsoDate;
  current: boolean;
  daysInMonth: number;
  daysWritten: number;
  gratitudeCount: number;
  reframeCount: number;
  completeReframes: number;
  entryCount: number;
  averageMood: number | null;
  moodLine: { day: number; mood: number }[];
  flowers: GardenFlower[];
  topTags: TagCount[];
  themes: string[];
  averageLift: number | null;
  topTraps: { id: string; name: string; count: number }[];
  summary: RecapSummary | null;
  firstDate: IsoDate | null;
  lastDate: IsoDate | null;
  nextDate: IsoDate | null;
}

const MAX_TOP_TAGS = 6;
const MAX_TOP_TRAPS = 3;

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

const MIN_THEME_LENGTH = 3;
const MIN_REPEATED_THEMES = 3;

function meaningfulWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  const bareWords = words.map((word) => word.replace(/'s$|’s$/, '').replace(/^'+|'+$/g, ''));
  return new Set(
    bareWords.filter((word) => word.length >= MIN_THEME_LENGTH && !STOPWORDS.has(word)),
  );
}

function countOccurrences<T>(values: Iterable<T>): Map<T, number> {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

export function gratitudeThemes(texts: string[], limit = 6): string[] {
  const entriesMentioning = countOccurrences(texts.flatMap((text) => [...meaningfulWords(text)]));
  const ranked = [...entriesMentioning].sort(
    ([wordA, countA], [wordB, countB]) => countB - countA || wordA.localeCompare(wordB),
  );
  const repeated = ranked.filter(([, mentions]) => mentions >= 2);
  const themes = repeated.length >= MIN_REPEATED_THEMES ? repeated : ranked;
  return themes.slice(0, limit).map(([word]) => word);
}

export function assertRecapMonth(month: string, today: IsoDate): asserts month is IsoMonth {
  if (!isIsoMonth(month)) throw new JournalError('invalid_date', 'That isn’t a valid month.');
  if (month > monthOf(today)) {
    throw new JournalError('future_date', 'That month hasn’t happened yet.');
  }
}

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

async function findTopTags(owner: Owner, month: IsoMonth): Promise<TagCount[]> {
  const { first, last } = monthBounds(month);
  return getDb()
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
    .limit(MAX_TOP_TAGS);
}

async function findNextWrittenDate(
  owner: Owner,
  after: IsoDate,
  today: IsoDate,
): Promise<IsoDate | null> {
  const [next] = await getDb()
    .select({ date: min(journalDays.date) })
    .from(journalDays)
    .where(
      and(
        eq(journalDays.userId, owner.id),
        gt(journalDays.date, after),
        lte(journalDays.date, today),
      ),
    );
  return next?.date ?? null;
}

async function findCachedSummary(owner: Owner, month: IsoMonth) {
  const [cached] = await getDb()
    .select()
    .from(monthlyRecaps)
    .where(and(eq(monthlyRecaps.userId, owner.id), eq(monthlyRecaps.yearMonth, month)));
  return cached ?? null;
}

function rankTraps(trapIds: string[]): MonthRecap['topTraps'] {
  return [...countOccurrences(trapIds)]
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, MAX_TOP_TRAPS)
    .map(([id, trapCount]) => ({ id, name: thinkingTrap(id)?.name ?? id, count: trapCount }));
}

const dayOfMonth = (date: IsoDate) => Number(date.slice(8, 10));

export async function getMonthRecap(owner: Owner, month: string): Promise<MonthRecap> {
  const today = todayIn(owner.timezone);
  assertRecapMonth(month, today);
  const { first, last } = monthBounds(month);

  const [written, flowers, topTags, nextDate, cachedSummary] = await Promise.all([
    monthEntries(owner, month),
    gardenFlowers(owner, { from: first, to: last }),
    findTopTags(owner, month),
    findNextWrittenDate(owner, last, today),
    findCachedSummary(owner, month),
  ]);

  const gratitudes = written.filter((entry) => entry.type === 'gratitude');
  const reframes = written.filter((entry) => entry.type === 'reframe');
  const lifts = reframes.map(moodLift).filter((lift) => lift !== null);
  const moodLine = flowers.flatMap(({ date, mood }) =>
    mood === null ? [] : [{ day: dayOfMonth(date), mood }],
  );

  return {
    month,
    today,
    current: month === monthOf(today),
    daysInMonth: dayOfMonth(last),
    daysWritten: flowers.length,
    gratitudeCount: gratitudes.length,
    reframeCount: reframes.length,
    completeReframes: reframes.filter((entry) => entry.status === 'complete').length,
    entryCount: written.length,
    averageMood: averageToOneDecimal(moodLine.map(({ mood }) => mood)),
    moodLine,
    flowers,
    topTags,
    themes: gratitudeThemes(gratitudes.map((entry) => entry.body)),
    averageLift: averageToOneDecimal(lifts),
    topTraps: rankTraps(reframes.flatMap((entry) => entry.traps ?? [])),
    summary: cachedSummary && {
      text: cachedSummary.aiSummary,
      provider: cachedSummary.aiProvider,
      model: cachedSummary.aiModel,
      generatedAt: cachedSummary.generatedAt.toISOString(),
      stale: written.length > cachedSummary.entryCountAtGeneration,
    },
    firstDate: flowers[0]?.date ?? null,
    lastDate: flowers.at(-1)?.date ?? null,
    nextDate,
  };
}

export async function saveRecapSummary(
  owner: Owner,
  month: IsoMonth,
  summary: { text: string; provider: string; model: string; entryCount: number },
): Promise<void> {
  const recap = {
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
    .values(recap)
    .onConflictDoUpdate({ target: [monthlyRecaps.userId, monthlyRecaps.yearMonth], set: recap });
}
