import { beforeEach, describe, expect, it } from 'vitest';

import { addDays, monthOf, todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { getLastWritten, getMonthSummary } from '../../../src/journal/calendar';
import { JournalError } from '../../../src/journal/errors';
import { createGratitudeEntry, createReframeEntry } from '../../../src/journal/service';
import { createTestUser, resetDb } from '../../support/db';

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

describe('getMonthSummary', () => {
  it('lists only written days of the month with their mood and counts', async () => {
    // Two days in a fixed past month, one day in another month.
    await createGratitudeEntry(user, '2026-03-04', { body: 'a', moodRating: 5 });
    await createGratitudeEntry(user, '2026-03-04', { body: 'b', moodRating: 3 });
    await createReframeEntry(user, '2026-03-04', { situation: 's', moodBefore: 1, moodAfter: 4 });
    await createGratitudeEntry(user, '2026-03-20', { body: 'c' });
    await createGratitudeEntry(user, '2026-04-01', { body: 'other month', moodRating: 1 });

    const view = await getMonthSummary(user, '2026-03');
    expect(view.month).toBe('2026-03');
    expect(view.today).toBe(today);
    expect(view.days).toEqual([
      { date: '2026-03-04', dayMood: 4, gratitudeCount: 2, reframeCount: 1 },
      { date: '2026-03-20', dayMood: null, gratitudeCount: 1, reframeCount: 0 },
    ]);
  });

  it('returns an empty month for a new journal and rejects bad months', async () => {
    expect((await getMonthSummary(user, monthOf(today))).days).toEqual([]);
    await expect(getMonthSummary(user, '2026-13')).rejects.toBeInstanceOf(JournalError);
  });

  it('only shows the owner’s days', async () => {
    await createGratitudeEntry(user, today, { body: 'mine' });
    const stranger = await createTestUser('UTC');
    expect((await getMonthSummary(stranger, monthOf(today))).days).toEqual([]);
  });
});

describe('getLastWritten', () => {
  it('is empty for a new journal', async () => {
    expect(await getLastWritten(user)).toEqual({
      lastWrittenAt: null,
      lastWrittenOn: null,
      entryCount: 0,
    });
  });

  it('uses when you wrote, not the date the entry is filed under', async () => {
    // Backfilling an old day still counts as writing today.
    await createGratitudeEntry(user, addDays(today, -30), { body: 'backfill' });
    const last = await getLastWritten(user);
    expect(last.lastWrittenOn).toBe(today);
    expect(last.entryCount).toBe(1);
    expect(Date.now() - new Date(last.lastWrittenAt as string).getTime()).toBeLessThan(60_000);
  });
});
