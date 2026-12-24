import { and, asc, eq, gte, lte } from 'drizzle-orm';

import { addMonthsToMonth, monthOf, todayIn, type IsoDate, type IsoMonth } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails } from '../db/schema';
import { dayMood } from './mood';
import type { Owner } from '../users/owner';

export interface GardenFlower {
  date: IsoDate;
  mood: number | null;
  kind: 'sunflower' | 'daisy' | 'sprout' | 'bloom';
  gratitudeCount: number;
  reframeCount: number;
  firstLine: string;
}

export interface GardenBed {
  month: IsoMonth;
  flowers: GardenFlower[];
}

export interface GardenView {
  today: IsoDate;
  totalFlowers: number;
  beds: GardenBed[];
}

const MAX_FIRST_LINE_LENGTH = 80;
const SUNFLOWER_MOOD = 4;

function firstLine(text: string): string {
  const line = text.split('\n')[0]?.trim() ?? '';
  if (line.length <= MAX_FIRST_LINE_LENGTH) return line;
  return `${line.slice(0, MAX_FIRST_LINE_LENGTH - 1).trimEnd()}…`;
}

export function flowerKind(
  day: { gratitude: number; reframes: number; completeReframes: number },
  mood: number | null,
): GardenFlower['kind'] {
  if (day.reframes > day.gratitude) return day.completeReframes > 0 ? 'bloom' : 'sprout';
  return mood !== null && mood >= SUNFLOWER_MOOD ? 'sunflower' : 'daisy';
}

interface WrittenEntry {
  type: 'gratitude' | 'reframe';
  body: string;
  moodRating: number | null;
  moodBefore: number | null;
  moodAfter: number | null;
  status: 'draft' | 'complete' | null;
}

function growFlower(date: IsoDate, written: WrittenEntry[]): GardenFlower {
  const reframes = written.filter((entry) => entry.type === 'reframe');
  const counts = {
    gratitude: written.length - reframes.length,
    reframes: reframes.length,
    completeReframes: reframes.filter((entry) => entry.status === 'complete').length,
  };
  const mood = dayMood(written.map((entry) => ({ ...entry, reframe: entry })));
  return {
    date,
    mood,
    kind: flowerKind(counts, mood),
    gratitudeCount: counts.gratitude,
    reframeCount: counts.reframes,
    firstLine: firstLine(written[0]?.body ?? ''),
  };
}

export async function gardenFlowers(
  owner: Owner,
  range?: { from: IsoDate; to: IsoDate },
): Promise<GardenFlower[]> {
  const ownedByWriter = eq(journalDays.userId, owner.id);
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
      and(
        ownedByWriter,
        range && gte(journalDays.date, range.from),
        range && lte(journalDays.date, range.to),
      ),
    )
    .orderBy(asc(journalDays.date), asc(entries.type), asc(entries.position));

  const entriesByDate = Map.groupBy(rows, (row) => row.date);
  return [...entriesByDate].map(([date, written]) => growFlower(date, written));
}

export async function getGarden(owner: Owner): Promise<GardenView> {
  const today = todayIn(owner.timezone);
  const flowers = await gardenFlowers(owner);
  const flowersByMonth = Map.groupBy(flowers, (flower) => monthOf(flower.date));

  const beds: GardenBed[] = [];
  const firstWrittenMonth = [...flowersByMonth.keys()].sort()[0];
  if (firstWrittenMonth) {
    for (
      let month = monthOf(today);
      month >= firstWrittenMonth;
      month = addMonthsToMonth(month, -1)
    ) {
      beds.push({ month, flowers: flowersByMonth.get(month) ?? [] });
    }
  }
  return { today, totalFlowers: flowers.length, beds };
}
