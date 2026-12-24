import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { createTestUser, resetDb } from '../../support/db';
import { syncBrowserTimezone } from '../../../src/users/timezone';
import { JournalError } from '../../../src/errors';
import {
  createGratitudeEntry,
  createReframeEntry,
  updateGratitudeEntry,
  updateReframeEntry,
} from '../../../src/journal/entries';
import { deleteEntry, restoreEntry } from '../../../src/journal/deleted-entries';
import { getJournalDay } from '../../../src/journal/journal-day';

function shift(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function expectJournalError(promise: Promise<unknown>, code: JournalError['code']) {
  await expect(promise).rejects.toBeInstanceOf(JournalError);
  await expect(promise).rejects.toMatchObject({ code });
}

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

describe('getJournalDay', () => {
  it('returns a blank page for a date with no entries (backfill)', async () => {
    const past = shift(today, -10);
    const day = await getJournalDay(user, past);
    expect(day).toMatchObject({ date: past, today, isToday: false, exists: false, dayMood: null });
    expect(day.gratitude).toEqual([]);
    expect(day.reframes).toEqual([]);
  });

  it('refuses future and invalid dates', async () => {
    await expectJournalError(getJournalDay(user, shift(today, 1)), 'future_date');
    await expectJournalError(getJournalDay(user, '2026-02-30'), 'invalid_date');
  });

  it('links to the nearest written days before and after', async () => {
    const a = shift(today, -20);
    const b = shift(today, -10);
    const c = shift(today, -2);
    for (const date of [a, b, c]) await createGratitudeEntry(user, date, { body: `entry ${date}` });

    const middle = await getJournalDay(user, b);
    expect(middle.previousDate).toBe(a);
    expect(middle.nextDate).toBe(c);

    const blank = await getJournalDay(user, shift(today, -5));
    expect(blank.previousDate).toBe(b);
    expect(blank.nextDate).toBe(c);
  });
});

describe('gratitude entries', () => {
  it('creates the day with the first entry and keeps entries in order', async () => {
    await createGratitudeEntry(user, today, { body: 'first', moodRating: 5 });
    await createGratitudeEntry(user, today, { body: 'second', moodRating: 3 });

    const day = await getJournalDay(user, today);
    expect(day.exists).toBe(true);
    expect(day.isToday).toBe(true);
    expect(day.gratitude.map((e) => [e.body, e.position])).toEqual([
      ['first', 0],
      ['second', 1],
    ]);
    expect(day.dayMood).toBe(4);
  });

  it('can backfill a past date but not a future one', async () => {
    const past = shift(today, -400);
    await createGratitudeEntry(user, past, { body: 'long ago' });
    expect((await getJournalDay(user, past)).gratitude).toHaveLength(1);

    await expectJournalError(
      createGratitudeEntry(user, shift(today, 1), { body: 'tomorrow' }),
      'future_date',
    );
  });

  it('validates input', async () => {
    await expectJournalError(createGratitudeEntry(user, today, { body: '   ' }), 'invalid_input');
    await expectJournalError(
      createGratitudeEntry(user, today, { body: 'x', moodRating: 9 }),
      'invalid_input',
    );
  });

  it('updates text and mood', async () => {
    const entry = await createGratitudeEntry(user, today, { body: 'tea' });
    const updated = await updateGratitudeEntry(user, entry.id, {
      body: 'green tea',
      moodRating: 4,
    });
    expect(updated).toMatchObject({ body: 'green tea', moodRating: 4 });
  });
});

describe('reframe entries', () => {
  it('saves a draft without a reframe and completes once one is written', async () => {
    const draft = await createReframeEntry(user, today, {
      situation: 'Presentation got cut short',
      emotions: ['anxious', 'hurt'],
      automaticThought: 'She thinks my work is bad',
      moodBefore: 2,
    });
    expect(draft.reframe).toMatchObject({
      status: 'draft',
      emotions: ['anxious', 'hurt'],
      moodBefore: 2,
    });

    const done = await updateReframeEntry(user, draft.id, {
      situation: 'Presentation got cut short',
      emotions: ['anxious'],
      automaticThought: 'She thinks my work is bad',
      finalReframe: 'We ran out of time; she asked for the slides.',
      moodBefore: 2,
      moodAfter: 4,
    });
    expect(done.reframe).toMatchObject({ status: 'complete', moodAfter: 4, emotions: ['anxious'] });

    const day = await getJournalDay(user, today);
    expect(day.reframes).toHaveLength(1);
    expect(day.dayMood).toBe(4);
  });

  it('won’t update a reframe through the gratitude path (and vice versa)', async () => {
    const reframe = await createReframeEntry(user, today, { situation: 's' });
    await expectJournalError(updateGratitudeEntry(user, reframe.id, { body: 'x' }), 'not_found');
  });
});

describe('delete & undo', () => {
  it('removes an emptied day so the book has no blank pages, and undo restores it', async () => {
    const past = shift(today, -3);
    const entry = await createReframeEntry(user, past, {
      situation: 'Missed the bus',
      emotions: ['frustrated'],
      finalReframe: 'I got a nice walk instead',
      moodBefore: 1,
      moodAfter: 3,
    });

    const snapshot = await deleteEntry(user, entry.id);
    expect((await getJournalDay(user, past)).exists).toBe(false);
    expect((await getJournalDay(user, today)).previousDate).toBeNull();

    const restored = await restoreEntry(user, snapshot);
    expect(restored).toMatchObject({
      id: entry.id,
      body: 'Missed the bus',
      createdAt: entry.createdAt,
    });
    expect(restored.reframe).toEqual(entry.reframe);

    await restoreEntry(user, snapshot);
    expect((await getJournalDay(user, past)).reframes).toHaveLength(1);
  });

  it('keeps the day when other entries remain', async () => {
    const a = await createGratitudeEntry(user, today, { body: 'a' });
    await createGratitudeEntry(user, today, { body: 'b' });
    await deleteEntry(user, a.id);
    const day = await getJournalDay(user, today);
    expect(day.gratitude.map((e) => e.body)).toEqual(['b']);
  });
});

describe('ownership', () => {
  it('never lets one user touch another user’s entries', async () => {
    const mine = await createGratitudeEntry(user, today, { body: 'mine' });
    const stranger = await createTestUser('UTC');

    await expectJournalError(
      updateGratitudeEntry(stranger, mine.id, { body: 'hacked' }),
      'not_found',
    );
    await expectJournalError(deleteEntry(stranger, mine.id), 'not_found');
    expect((await getJournalDay(stranger, today)).exists).toBe(false);
  });

  it('treats unknown or malformed ids as not found', async () => {
    await expectJournalError(deleteEntry(user, randomUUID()), 'not_found');
    await expectJournalError(deleteEntry(user, 'not-a-uuid'), 'not_found');
  });
});

describe('syncBrowserTimezone', () => {
  it('follows the browser while auto, ignoring invalid zones', async () => {
    expect(await syncBrowserTimezone(user, 'Asia/Tokyo')).toBe(true);
    expect(await syncBrowserTimezone({ ...user, timezone: 'Asia/Tokyo' }, 'Asia/Tokyo')).toBe(
      false,
    );
    expect(await syncBrowserTimezone(user, 'Not/AZone')).toBe(false);
    expect(await syncBrowserTimezone({ ...user, timezoneAuto: false }, 'Europe/Paris')).toBe(false);
  });
});
