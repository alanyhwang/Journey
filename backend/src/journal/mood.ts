export interface MoodSource {
  type: 'gratitude' | 'reframe';
  moodRating: number | null;
  reframe?: { moodBefore: number | null; moodAfter: number | null } | null;
}

export function entryMood(entry: MoodSource): number | null {
  if (entry.type === 'gratitude') return entry.moodRating;
  return entry.reframe?.moodAfter ?? entry.reframe?.moodBefore ?? null;
}

export function averageToOneDecimal(values: number[]): number | null {
  if (values.length === 0) return null;
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.round(average * 10) / 10;
}

export function moodLift(ratings: {
  moodBefore: number | null;
  moodAfter: number | null;
}): number | null {
  const { moodBefore, moodAfter } = ratings;
  return moodBefore === null || moodAfter === null ? null : moodAfter - moodBefore;
}

export function dayMood(entries: MoodSource[]): number | null {
  const ratings = entries.map(entryMood).filter((rating) => rating !== null);
  return averageToOneDecimal(ratings);
}
