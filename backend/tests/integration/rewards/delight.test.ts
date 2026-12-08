import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { addDays, monthOf, todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { addDecoration } from '../../../src/decorations/service';
import { getGarden } from '../../../src/journal/garden';
import { createGratitudeEntry, createReframeEntry } from '../../../src/journal/service';
import { openSunshineJar } from '../../../src/reminders/sunshine';
import { countInteraction, getRewards, markRewardsSeen } from '../../../src/rewards/service';
import { createTestUser, resetDb } from '../../support/db';

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

describe('sticker rewards', () => {
  it('starts with the starter stickers and nothing to celebrate', async () => {
    const rewards = await getRewards(user);
    expect(rewards.unlocked).toContain('cat-tabby');
    expect(rewards.unlocked).not.toContain('cat-orange');
    expect(rewards.locked.find((l) => l.slug === 'cat-orange')?.hint).toMatch(/first entry/);
    expect(rewards.fresh).toEqual([]);
  });

  it('unlocks milestones once, celebrates them once', async () => {
    await createGratitudeEntry(user, addDays(today, -2), { body: 'backfilled tea' });
    const rewards = await getRewards(user);
    // First entry, written for a past day, in some season.
    expect(rewards.unlocked).toEqual(expect.arrayContaining(['cat-orange', 'owl']));
    expect(rewards.fresh.map((f) => f.slug)).toEqual(expect.arrayContaining(['cat-orange', 'owl']));

    await markRewardsSeen(
      user,
      rewards.fresh.map((f) => f.slug),
    );
    const again = await getRewards(user);
    expect(again.fresh).toEqual([]);
    expect(again.unlocked).toContain('owl');
  });

  it('counts meadow interactions toward stickers', async () => {
    for (let i = 0; i < 9; i++) await countInteraction(user, 'pet_cat');
    expect((await getRewards(user)).unlocked).not.toContain('cat-loaf');
    expect(await countInteraction(user, 'pet_cat')).toBe(10);
    expect((await getRewards(user)).unlocked).toContain('cat-loaf');
    await expect(countInteraction(user, 'tickle_dragon')).rejects.toThrow();
  });

  it('won’t stick a locked sticker on a page', async () => {
    await createGratitudeEntry(user, today, { body: 'tea' });
    const sticker = {
      id: randomUUID(),
      kind: 'sticker' as const,
      side: 'left' as const,
      x: 50,
      y: 50,
      scale: 1,
    };
    await expect(addDecoration(user, today, { ...sticker, slug: 'deer' })).rejects.toMatchObject({
      code: 'invalid_input',
    });
    // Earned just now (first entry) even though nothing has checked yet.
    await expect(
      addDecoration(user, today, { ...sticker, slug: 'cat-orange' }),
    ).resolves.toBeTruthy();
  });
});

describe('sunshine jar', () => {
  it('pulls out past gratitude and finished reframes, never today’s', async () => {
    expect(await openSunshineJar(user)).toBeNull();
    await createGratitudeEntry(user, today, { body: 'today only' });
    expect(await openSunshineJar(user)).toBeNull();

    await createGratitudeEntry(user, addDays(today, -3), { body: 'warm socks', moodRating: 5 });
    await createReframeEntry(user, addDays(today, -4), { situation: 'draft only' });
    await createReframeEntry(user, addDays(today, -5), {
      situation: 'missed the bus',
      automaticThought: 'I ruin everything',
      finalReframe: 'Buses come again',
    });

    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const note = await openSunshineJar(user);
      expect(note).not.toBeNull();
      seen.add(note!.text);
      if (note!.type === 'reframe') expect(note!.reframe?.reframe).toBe('Buses come again');
    }
    expect(seen).toEqual(new Set(['warm socks', 'missed the bus']));
    expect((await getRewards(user)).unlocked).toContain('firefly-jar');
  });
});

describe('mood garden', () => {
  it('plants one flower per written day, one bed per month, newest first', async () => {
    expect((await getGarden(user)).beds).toEqual([]);
    const lastMonth = addDays(`${monthOf(today)}-01`, -1);
    await createGratitudeEntry(user, lastMonth, { body: 'snow\nsecond line', moodRating: 5 });
    await createGratitudeEntry(user, today, { body: 'tea' });
    await createReframeEntry(user, today, { situation: 'worry', finalReframe: 'it’s ok' });
    await createReframeEntry(user, today, { situation: 'worry 2', finalReframe: 'still ok' });

    const garden = await getGarden(user);
    expect(garden.totalFlowers).toBe(2);
    expect(garden.beds.map((b) => b.month)).toEqual([monthOf(today), monthOf(lastMonth)]);
    expect(garden.beds[1]!.flowers[0]).toMatchObject({
      kind: 'sunflower',
      mood: 5,
      firstLine: 'snow',
    });
    expect(garden.beds[0]!.flowers[0]).toMatchObject({ kind: 'bloom', firstLine: 'tea' });
  });
});
