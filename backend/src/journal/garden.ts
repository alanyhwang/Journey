import { and, asc, eq, gte, lte } from 'drizzle-orm';

import { addMonthsToMonth, monthOf, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { dayMood, type MoodSource } from './mood';
import type { Owner } from './service';

/**
 * The mood garden (plan §3.7): every written day plants a flower, one bed per month. It only
 * ever grows — nothing wilts, and empty months simply rest.
 */

export interface GardenFlower {
  date: IsoDate;
  /** Day mood 0–5, or null when nothing was rated. */
  mood: number | null;
  /** Gratitude days grow sunflowers and daisies; reframe days a sprout that blooms once reframed. */
  kind: 'sunflower' | 'daisy' | 'sprout' | 'bloom';
  gratitudeCount: number;
  reframeCount: number;
  /** The start of the day's first entry, for the hover note. */
  firstLine: string;
}

export interface GardenBed {
  month: IsoMonth;
  flowers: GardenFlower[];
}

export interface GardenView {
  today: IsoDate;
  totalFlowers: number;
  /** From the first written month to this month, newest first. */
  beds: GardenBed[];
}

const FIRST_LINE = 80;

function firstLine(text: string): string {
  const line = text.split('\n')[0]?.trim() ?? '';
  return line.length > FIRST_LINE ? `${line.slice(0, FIRST_LINE - 1).trimEnd()}…` : line;
}

/** Which flower a day grows. */
export function flowerKind(
  day: { gratitude: number; reframes: number; completeReframes: number },
  mood: number | null,
): GardenFlower['kind'] {
  if (day.reframes > day.gratitude) return day.completeReframes > 0 ? 'bloom' : 'sprout';
  return mood !== null && mood >= 4 ? 'sunflower' : 'daisy';
}

/** One flower per written day, in date order (optionally only between two dates). */
export async function gardenFlowers(
  owner: Owner,
  range?: { from: IsoDate; to: IsoDate },
): Promise<GardenFlower[]> {
  const mine = eq(journalDays.userId, owner.id);
  const rows = await getDb()
    .select({
      date: journalDays.date,
      type: entries.type,
      body: entries.body,
      moodRating: entries.moodRating,
      moodBefore: reframeDetails.moodBefore,
      moodAfter: reframeDetails.moodAfter,
      status: reframeDetails.status,
    })
    .from(journalDays)
    .innerJoin(entries, eq(entries.journalDayId, journalDays.id))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(
      range ? and(mine, gte(journalDays.date, range.from), lte(journalDays.date, range.to)) : mine,
    )
    // Gratitude first, so the hover note starts with what made you glad.
    .orderBy(asc(journalDays.date), asc(entries.type), asc(entries.position));

  const days = new Map<
    IsoDate,
    {
      sources: MoodSource[];
      gratitude: number;
      reframes: number;
      completeReframes: number;
      first: string;
    }
  >();
  for (const r of rows) {
    const d = days.get(r.date) ?? {
      sources: [],
      gratitude: 0,
      reframes: 0,
      completeReframes: 0,
      first: firstLine(r.body),
    };
    d.sources.push({
      type: r.type,
      moodRating: r.moodRating,
      reframe: { moodBefore: r.moodBefore, moodAfter: r.moodAfter },
    });
    if (r.type === 'gratitude') d.gratitude++;
    else {
      d.reframes++;
      if (r.status === 'complete') d.completeReframes++;
    }
    days.set(r.date, d);
  }

  return [...days].map(([date, d]) => {
    const mood = dayMood(d.sources);
    return {
      date,
      mood,
      kind: flowerKind(d, mood),
      gratitudeCount: d.gratitude,
      reframeCount: d.reframes,
      firstLine: d.first,
    };
  });
}

export async function getGarden(owner: Owner): Promise<GardenView> {
  const today = todayIn(owner.timezone);
  const flowers = await gardenFlowers(owner);
  const byMonth = new Map<IsoMonth, GardenFlower[]>();
  for (const flower of flowers) {
    const month = monthOf(flower.date);
    byMonth.set(month, [...(byMonth.get(month) ?? []), flower]);
  }

  const beds: GardenBed[] = [];
  const first = [...byMonth.keys()].sort()[0];
  if (first) {
    for (let m = monthOf(today); m >= first; m = addMonthsToMonth(m, -1)) {
      beds.push({ month: m, flowers: byMonth.get(m) ?? [] });
    }
  }
  return { today, totalFlowers: flowers.length, beds };
}
