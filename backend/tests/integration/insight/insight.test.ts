import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { summarizeMonth } from '../../../src/ai/month-summary';
import { addDays, monthOf, todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { getInsights } from '../../../src/journal/insights';
import { getMonthRecap } from '../../../src/journal/recap';
import { searchEntries } from '../../../src/journal/search';
import {
  createGratitudeEntry,
  createReframeEntry,
  updateGratitudeEntry,
} from '../../../src/journal/entries';
import { deleteEntry, restoreEntry } from '../../../src/journal/deleted-entries';
import { getJournalDay } from '../../../src/journal/journal-day';
import { listTags } from '../../../src/journal/tags';
import { createTestUser, resetDb } from '../../support/db';
import { MOCK_SUMMARY, startMockLlm, type MockLlm } from '../../support/mock-llm.mjs';

let mock: MockLlm;
let user: User;
let today: string;

beforeAll(async () => {
  mock = await startMockLlm();
  process.env.LLM_PROVIDER = 'local';
  process.env.LOCAL_LLM_BASE_URL = mock.url;
  delete process.env.LOCAL_LLM_MODEL;
});

afterAll(async () => {
  await mock.close();
});

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
  mock.requests.length = 0;
});

describe('tags', () => {
  it('come from chips and #hashtags, and follow edits and undo', async () => {
    const entry = await createGratitudeEntry(user, today, {
      body: 'Pancakes with #Family',
      tags: ['Weekend'],
    });
    expect(entry.tags).toEqual(['family', 'weekend']);

    const edited = await updateGratitudeEntry(user, entry.id, {
      body: 'Pancakes, just me',
      tags: ['weekend'],
    });
    expect(edited.tags).toEqual(['weekend']);
    expect((await getJournalDay(user, today)).gratitude[0]!.tags).toEqual(['weekend']);

    const reframe = await createReframeEntry(user, today, {
      situation: 'Meeting ran late',
      finalReframe: 'It was one long day #work',
    });
    expect(reframe.tags).toEqual(['work']);
    expect(await listTags(user)).toEqual([
      { name: 'weekend', count: 1 },
      { name: 'work', count: 1 },
    ]);

    const snapshot = await deleteEntry(user, entry.id);
    await restoreEntry(user, snapshot);
    expect((await getJournalDay(user, today)).gratitude[0]!.tags).toEqual(['weekend']);
  });
});

describe('search', () => {
  beforeEach(async () => {
    await createGratitudeEntry(user, addDays(today, -10), {
      body: 'Hot cocoa by the window',
      moodRating: 5,
      tags: ['cozy'],
    });
    await createGratitudeEntry(user, addDays(today, -3), { body: 'A good book', moodRating: 2 });
    await createReframeEntry(user, addDays(today, -1), {
      situation: 'Spilled coffee',
      automaticThought: 'I ruin everything',
      finalReframe: 'Accidents happen to everyone, even cocoa lovers',
      moodBefore: 1,
      moodAfter: 3,
    });
  });

  it('finds words as you type them, in gratitude and in reframes, highlighted', async () => {
    const view = await searchEntries(user, { q: 'coco' });
    expect(view.searched).toBe(true);
    expect(view.results.map((r) => r.type).sort()).toEqual(['gratitude', 'reframe']);
    expect(view.results.find((r) => r.type === 'gratitude')?.snippet).toContain('«cocoa»');
    expect((await searchEntries(user, { q: 'nothing-like-this' })).results).toEqual([]);
  });

  it('filters by type, tag, mood and dates', async () => {
    expect((await searchEntries(user, { type: 'reframe' })).results).toHaveLength(1);
    const tagged = await searchEntries(user, { tag: '#Cozy' });
    expect(tagged.results).toHaveLength(1);
    expect(tagged.results[0]!.tags).toEqual(['cozy']);
    expect((await searchEntries(user, { moodMin: 3 })).results).toHaveLength(2);
    expect(
      (await searchEntries(user, { from: addDays(today, -5), to: addDays(today, -2) })).results,
    ).toHaveLength(1);
  });

  it('shows the latest entries when nothing is asked, and only the owner’s', async () => {
    const view = await searchEntries(user, {});
    expect(view.searched).toBe(false);
    expect(view.results[0]!.type).toBe('reframe');
    const stranger = await createTestUser('UTC');
    expect((await searchEntries(stranger, { q: 'cocoa' })).results).toEqual([]);
  });
});

describe('insights', () => {
  it('counts the thinking traps on reframes and keeps the best ones', async () => {
    await createReframeEntry(user, addDays(today, -2), {
      situation: 'No reply to my message',
      automaticThought: 'She’s annoyed with me',
      finalReframe: 'She’s probably just busy',
      thinkingTraps: ['mind-reading'],
      moodBefore: 1,
      moodAfter: 4,
    });
    await createReframeEntry(user, addDays(today, -1), {
      situation: 'Late train',
      thinkingTraps: ['mind-reading', 'catastrophising'],
    });
    const view = await getInsights(user);
    expect(view.reframes).toBe(2);
    expect(view.completeReframes).toBe(1);
    expect(view.noticed[0]).toMatchObject({ id: 'mind-reading', count: 2, recent: 2 });
    expect(view.noticed[0]!.best).toEqual([
      expect.objectContaining({ reframe: 'She’s probably just busy', lift: 3 }),
    ]);
  });
});

describe('monthly recap', () => {
  it('sums up the month so far, live', async () => {
    const month = monthOf(today);
    const day = `${month}-01`;
    await createGratitudeEntry(user, day, { body: 'Cocoa and #snow', moodRating: 4 });
    await createGratitudeEntry(user, day, { body: 'More cocoa', moodRating: 2 });
    await createReframeEntry(user, day, {
      situation: 'Lost my keys',
      finalReframe: 'Found them later',
      moodBefore: 1,
      moodAfter: 3,
      thinkingTraps: ['catastrophising'],
    });

    const recap = await getMonthRecap(user, month);
    expect(recap).toMatchObject({
      current: true,
      daysWritten: 1,
      gratitudeCount: 2,
      reframeCount: 1,
      completeReframes: 1,
      entryCount: 3,
      averageLift: 2,
      topTags: [{ name: 'snow', count: 1 }],
      topTraps: [{ id: 'catastrophising', name: 'Catastrophising', count: 1 }],
      summary: null,
      firstDate: day,
    });
    expect(recap.themes[0]).toBe('cocoa');
    expect(recap.moodLine).toEqual([{ day: 1, mood: 3 }]);
    await expect(getMonthRecap(user, '2999-01')).rejects.toMatchObject({ code: 'future_date' });
  });

  it('writes an AI note on request, caches it, and offers a refresh after new entries', async () => {
    const month = monthOf(today);
    expect(await summarizeMonth(user, month, 'This month')).toEqual({ status: 'empty' });
    await createGratitudeEntry(user, `${month}-01`, { body: 'Cocoa and a good book' });

    const result = await summarizeMonth(user, month, 'This month');
    expect(result).toMatchObject({ status: 'ok', text: MOCK_SUMMARY, provider: 'local' });
    expect(mock.requests.at(-1)!.messages.at(-1)!.content).toContain('Cocoa and a good book');

    let recap = await getMonthRecap(user, month);
    expect(recap.summary).toMatchObject({ text: MOCK_SUMMARY, stale: false });
    await createGratitudeEntry(user, `${month}-01`, { body: 'Another one' });
    recap = await getMonthRecap(user, month);
    expect(recap.summary?.stale).toBe(true);
  });
});
