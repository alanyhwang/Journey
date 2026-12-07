import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { addDays, addMonths, todayIn } from '../../../src/dates';
import { getDb } from '../../../src/db';
import { resurfaced, settings, type User } from '../../../src/db/schema';
import { createGratitudeEntry, createReframeEntry } from '../../../src/journal/service';
import { pickHappyReminder } from '../../../src/reminders/happy-reminder';
import { createTestUser, resetDb } from '../../support/db';

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

/** Pretend every reminder so far was shown long ago (outside the sticky window). */
async function ageShownReminders(minutes: number) {
  await getDb()
    .update(resurfaced)
    .set({ shownAt: sql`shown_at - make_interval(mins => ${minutes})` });
}

describe('pickHappyReminder', () => {
  it('returns nothing for a new journal or when only today has entries', async () => {
    expect(await pickHappyReminder(user)).toBeNull();
    await createGratitudeEntry(user, today, { body: 'today', moodRating: 5 });
    expect(await pickHappyReminder(user)).toBeNull();
  });

  it('prefers an entry from exactly a year ago', async () => {
    await createGratitudeEntry(user, addDays(today, -3), {
      body: 'recent and happy',
      moodRating: 5,
    });
    await createGratitudeEntry(user, addMonths(today, -12), { body: 'a year ago' });

    const reminder = await pickHappyReminder(user);
    expect(reminder).toMatchObject({ body: 'a year ago', kind: 'on_this_day', span: 'year' });
  });

  it('only resurfaces gratitude entries', async () => {
    await createReframeEntry(user, addDays(today, -2), { situation: 'a hard day' });
    expect(await pickHappyReminder(user)).toBeNull();
  });

  it('keeps the same reminder on reload, then moves on without repeating', async () => {
    await createGratitudeEntry(user, addDays(today, -5), { body: 'first', moodRating: 5 });
    await createGratitudeEntry(user, addDays(today, -6), { body: 'second', moodRating: 5 });

    const a = await pickHappyReminder(user);
    const again = await pickHappyReminder(user);
    expect(again?.entryId).toBe(a?.entryId); // reload within minutes → same one

    await ageShownReminders(15);
    const b = await pickHappyReminder(user);
    expect(b).not.toBeNull();
    expect(b?.entryId).not.toBe(a?.entryId); // next open → the other one

    await ageShownReminders(15);
    expect(await pickHappyReminder(user)).toBeNull(); // both shown within 30 days
  });

  it('respects the happy-reminders setting', async () => {
    await createGratitudeEntry(user, addDays(today, -5), { body: 'x', moodRating: 5 });
    await getDb()
      .update(settings)
      .set({ happyRemindersEnabled: false })
      .where(eq(settings.userId, user.id));
    expect(await pickHappyReminder(user)).toBeNull();
  });
});
