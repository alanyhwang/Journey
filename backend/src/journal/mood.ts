/**
 * Day mood (plan §3.4): the average of the day's rated entries.
 * Gratitude entries use their own rating; reframes use the "after" rating, falling back to
 * "before". Unrated entries are ignored. Returns null when nothing on the day is rated.
 */
export interface MoodSource {
  type: 'gratitude' | 'reframe';
  moodRating: number | null;
  reframe?: { moodBefore: number | null; moodAfter: number | null } | null;
}

export function entryMood(entry: MoodSource): number | null {
  if (entry.type === 'gratitude') return entry.moodRating;
  return entry.reframe?.moodAfter ?? entry.reframe?.moodBefore ?? null;
}

export function dayMood(entries: MoodSource[]): number | null {
  const ratings = entries.map(entryMood).filter((r): r is number => r !== null);
  if (ratings.length === 0) return null;
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return Math.round(avg * 10) / 10;
}
