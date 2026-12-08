import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { exportJournal, importJournal } from '../../../src/data/backup';
import { addDays, todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { addDecoration, saveDoodle } from '../../../src/decorations/service';
import { searchEntries } from '../../../src/journal/search';
import {
  createGratitudeEntry,
  createReframeEntry,
  getJournalDay,
} from '../../../src/journal/service';
import { countInteraction, getRewards } from '../../../src/rewards/service';
import { createTestUser, resetDb } from '../../support/db';

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

async function fillJournal(owner: User) {
  const day = addDays(today, -2);
  await createGratitudeEntry(owner, day, { body: 'Cocoa with #family', moodRating: 5 });
  await createReframeEntry(owner, day, {
    situation: 'Missed the bus',
    automaticThought: 'I ruin everything',
    finalReframe: 'Buses come again',
    thinkingTraps: ['overgeneralising'],
    moodBefore: 1,
    moodAfter: 3,
    tags: ['commute'],
  });
  await addDecoration(owner, day, {
    id: randomUUID(),
    kind: 'washi',
    side: 'left',
    slug: 'gingham',
    x: 40,
    y: 10,
    length: 40,
  });
  await saveDoodle(owner, day, {
    side: 'right',
    strokes: [{ color: 'rose', size: 2, points: [1, 1, 5, 5] }],
  });
  await countInteraction(owner, 'pet_cat');
  return day;
}

describe('JSON export and import', () => {
  it('round-trips a whole journal into an empty one', async () => {
    const day = await fillJournal(user);
    await getRewards(user); // unlock milestone stickers so they're exported too
    const file = JSON.parse(JSON.stringify(await exportJournal(user)));
    expect(file).toMatchObject({ format: 'journey-export', version: 1 });
    expect(JSON.stringify(file)).not.toMatch(/api[_-]?key/i);

    const fresh = await createTestUser('UTC');
    const summary = await importJournal(fresh, file);
    expect(summary).toEqual({
      days: 0,
      entriesAdded: 0, // same ids already exist (the original journal is in this database)
      entriesSkipped: 2,
      futureSkipped: 0,
      decorations: 0,
    });

    // Into a database without the original (as on a new machine): wipe and import.
    await resetDb();
    const restored = await createTestUser('UTC');
    expect(await importJournal(restored, file)).toEqual({
      days: 1,
      entriesAdded: 2,
      entriesSkipped: 0,
      futureSkipped: 0,
      decorations: 2,
    });
    const page = await getJournalDay(restored, day);
    expect(page.gratitude[0]).toMatchObject({ body: 'Cocoa with #family', tags: ['family'] });
    expect(page.reframes[0]?.reframe).toMatchObject({
      finalReframe: 'Buses come again',
      thinkingTraps: ['overgeneralising'],
      status: 'complete',
    });
    expect(page.reframes[0]?.tags).toEqual(['commute']);
    expect(page.decorations.map((d) => d.kind).sort()).toEqual(['doodle', 'washi']);
    expect((await searchEntries(restored, { q: 'buses' })).results).toHaveLength(1);
    expect((await getRewards(restored)).fresh).toEqual([]); // celebrated before; not again
  });

  it('is safe to import twice', async () => {
    await fillJournal(user);
    const file = JSON.parse(JSON.stringify(await exportJournal(user)));
    const again = await importJournal(user, file);
    expect(again).toMatchObject({ entriesAdded: 0, entriesSkipped: 2, decorations: 0 });
    expect((await exportJournal(user)).days).toHaveLength(1);
  });

  it('refuses files that aren’t Journey exports, or are damaged', async () => {
    await expect(importJournal(user, { hello: 'world' })).rejects.toThrow(/isn’t a Journey export/);
    await expect(importJournal(user, { format: 'journey-export', version: 99 })).rejects.toThrow(
      /different version/,
    );
    await expect(
      importJournal(user, {
        format: 'journey-export',
        version: 1,
        exportedAt: new Date().toISOString(),
        days: [{ date: 'not-a-date', entries: [] }],
      }),
    ).rejects.toThrow(/damaged/);
  });

  it('skips days after today', async () => {
    const file = {
      format: 'journey-export',
      version: 1,
      exportedAt: new Date().toISOString(),
      days: [
        {
          date: addDays(today, 3),
          entries: [
            {
              id: randomUUID(),
              type: 'gratitude',
              body: 'from the future',
              moodRating: null,
              position: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        },
      ],
    };
    expect(await importJournal(user, file)).toMatchObject({ entriesAdded: 0, futureSkipped: 1 });
  });
});
