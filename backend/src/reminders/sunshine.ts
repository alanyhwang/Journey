import { and, eq, gt, lt, or } from 'drizzle-orm';

import { todayIn, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, journalDays, reframeDetails, resurfaced } from '../db/schema';
import type { Owner } from '../users/owner';
import { entryMood } from '../journal/mood';
import { countInteraction } from '../rewards/service';

export interface SunshineNote {
  entryId: string;
  date: IsoDate;
  type: 'gratitude' | 'reframe';
  text: string;
  reframe: { thought: string; reframe: string } | null;
  mood: number | null;
}

export interface SunshineCandidate {
  entryId: string;
  mood: number | null;
}

const MIDDLING_MOOD = 2.5;
const REPEAT_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

export function sunshineWeight(mood: number | null): number {
  const clampedMood = Math.min(5, Math.max(0, mood ?? MIDDLING_MOOD));
  return (clampedMood + 1) ** 1.5;
}

export function chooseSunshine<T extends SunshineCandidate>(
  candidates: T[],
  recentlyShown: ReadonlySet<string>,
  random: () => number = Math.random,
): T | null {
  const fresh = candidates.filter(({ entryId }) => !recentlyShown.has(entryId));
  const pool = fresh.length > 0 ? fresh : candidates;
  if (pool.length === 0) return null;
  const totalWeight = pool.reduce((sum, candidate) => sum + sunshineWeight(candidate.mood), 0);
  let remaining = random() * totalWeight;
  for (const candidate of pool) {
    remaining -= sunshineWeight(candidate.mood);
    if (remaining < 0) return candidate;
  }
  return pool.at(-1) ?? null;
}

async function findPastNotes(owner: Owner, today: IsoDate): Promise<SunshineNote[]> {
  const rows = await getDb()
    .select({ date: journalDays.date, entry: entries, reframe: reframeDetails })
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
  return rows.map(({ date, entry, reframe }) => ({
    entryId: entry.id,
    date,
    type: entry.type,
    text: entry.body,
    reframe:
      entry.type === 'reframe'
        ? { thought: reframe?.automaticThought ?? '', reframe: reframe?.finalReframe ?? '' }
        : null,
    mood: entryMood({ type: entry.type, moodRating: entry.moodRating, reframe }),
  }));
}

async function findRecentlyDrawnIds(owner: Owner): Promise<Set<string>> {
  const drawn = await getDb()
    .select({ entryId: resurfaced.entryId })
    .from(resurfaced)
    .where(
      and(
        eq(resurfaced.userId, owner.id),
        eq(resurfaced.source, 'jar'),
        gt(resurfaced.shownAt, new Date(Date.now() - REPEAT_AFTER_MS)),
      ),
    );
  return new Set(drawn.map(({ entryId }) => entryId));
}

export async function openSunshineJar(owner: Owner): Promise<SunshineNote | null> {
  const notes = await findPastNotes(owner, todayIn(owner.timezone));
  const note = chooseSunshine(notes, await findRecentlyDrawnIds(owner));
  await countInteraction(owner, 'sunshine_jar');
  if (!note) return null;

  await getDb()
    .insert(resurfaced)
    .values({ userId: owner.id, entryId: note.entryId, source: 'jar' });
  return note;
}
