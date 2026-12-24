import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { addDays, todayIn } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import {
  addDecoration,
  removeDecoration,
  saveDoodle,
  updateDecoration,
} from '../../../src/decorations/service';
import { JournalError } from '../../../src/errors';
import { createGratitudeEntry } from '../../../src/journal/entries';
import { deleteEntry, restoreEntry } from '../../../src/journal/deleted-entries';
import { getJournalDay } from '../../../src/journal/journal-day';
import { createTestUser, resetDb } from '../../support/db';

let user: User;
let today: string;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  today = todayIn('UTC');
});

const sticker = (over: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  kind: 'sticker' as const,
  side: 'left' as const,
  slug: 'cat-orange' as const,
  x: 30,
  y: 40,
  rotation: -8,
  scale: 1.2,
  z: 1,
  ...over,
});

describe('decorations', () => {
  it('sticks stickers and washi tape on a written page and shows them with the day', async () => {
    await createGratitudeEntry(user, today, { body: 'tea' });
    const cat = await addDecoration(user, today, sticker());
    const tape = await addDecoration(user, today, {
      id: randomUUID(),
      kind: 'washi',
      side: 'right',
      slug: 'gingham',
      x: 50,
      y: 5,
      rotation: 3,
      length: 45,
      z: 2,
    });

    expect(cat).toMatchObject({ kind: 'sticker', slug: 'cat-orange', x: 30, scale: 1.2 });
    expect(tape).toMatchObject({ kind: 'washi', slug: 'gingham', length: 45, side: 'right' });
    const day = await getJournalDay(user, today);
    expect(day.decorations.map((d) => d.id)).toEqual([cat.id, tape.id]);
  });

  it('won’t decorate a blank page, a future page or with unknown art', async () => {
    await expect(addDecoration(user, today, sticker())).rejects.toMatchObject({
      code: 'blank_page',
    });
    await expect(addDecoration(user, addDays(today, 1), sticker())).rejects.toMatchObject({
      code: 'future_date',
    });
    await createGratitudeEntry(user, today, { body: 'tea' });
    await expect(addDecoration(user, today, sticker({ slug: 'dragon' }))).rejects.toBeInstanceOf(
      JournalError,
    );
    await expect(addDecoration(user, today, sticker({ x: 500 }))).rejects.toBeInstanceOf(
      JournalError,
    );
  });

  it('moves, turns, resizes and removes a sticker — only for its owner', async () => {
    await createGratitudeEntry(user, today, { body: 'tea' });
    const cat = await addDecoration(user, today, sticker());

    const moved = await updateDecoration(user, cat.id, { x: 70, side: 'right', rotation: 15 });
    expect(moved).toMatchObject({ x: 70, y: 40, side: 'right', rotation: 15 });

    const stranger = await createTestUser('UTC');
    await expect(updateDecoration(stranger, cat.id, { x: 1 })).rejects.toMatchObject({
      code: 'not_found',
    });
    await expect(removeDecoration(stranger, cat.id)).rejects.toMatchObject({ code: 'not_found' });
    await expect(addDecoration(stranger, today, sticker({ id: cat.id }))).rejects.toMatchObject({
      code: 'blank_page',
    });

    await removeDecoration(user, cat.id);
    expect((await getJournalDay(user, today)).decorations).toEqual([]);
  });

  it('keeps one doodle per page side, and clears it with an empty list', async () => {
    await createGratitudeEntry(user, today, { body: 'tea' });
    const stroke = { color: 'graphite' as const, size: 1 as const, points: [10, 10, 12, 14] };

    const first = await saveDoodle(user, today, { side: 'left', strokes: [stroke] });
    const second = await saveDoodle(user, today, {
      side: 'left',
      strokes: [stroke, { ...stroke, color: 'rose' }],
    });
    expect(second?.id).toBe(first?.id);
    expect((await getJournalDay(user, today)).decorations).toHaveLength(1);

    await expect(
      saveDoodle(user, today, { side: 'left', strokes: [{ ...stroke, points: [1, 2, 3] }] }),
    ).rejects.toBeInstanceOf(JournalError);

    expect(await saveDoodle(user, today, { side: 'left', strokes: [] })).toBeNull();
    expect((await getJournalDay(user, today)).decorations).toEqual([]);
  });

  it('brings a page’s decorations back when deleting its last entry is undone', async () => {
    const entry = await createGratitudeEntry(user, today, { body: 'tea' });
    const cat = await addDecoration(user, today, sticker());
    await saveDoodle(user, today, {
      side: 'right',
      strokes: [{ color: 'sky', size: 2, points: [1, 1, 2, 2] }],
    });

    const snapshot = await deleteEntry(user, entry.id);
    expect(snapshot.decorations).toHaveLength(2);
    expect((await getJournalDay(user, today)).decorations).toEqual([]);

    await restoreEntry(user, snapshot);
    const day = await getJournalDay(user, today);
    expect(day.decorations).toHaveLength(2);
    expect(day.decorations.find((d) => d.kind === 'sticker')).toMatchObject({ id: cat.id });
  });
});
