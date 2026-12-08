import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/** Phase 7: sticker rewards, the sunshine jar, the mood garden, nature sounds, meadow toys. */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const past = daysAgo(4);
const SHOTS = process.env.DELIGHT_SHOTS;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

async function addGratitude(page: Page, date: string, text: string, mood?: number) {
  await page.goto(`/journal/${date}`);
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left.getByPlaceholder('Something small that made you smile…').fill(text);
  if (mood !== undefined) {
    await left.getByRole('button', { name: new RegExp(`^${mood} flowers?$`) }).click();
  }
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText(text)).toBeVisible();
}

test('locked stickers wait in the drawer; writing unlocks new friends', async ({ page }) => {
  await page.goto('/');
  // Nothing written yet: no celebration.
  await expect(page.getByRole('dialog', { name: /new friend/ })).toHaveCount(0);

  await addGratitude(page, past, 'Cocoa and a good book', 5);
  // First entry (orange cat), written for an earlier day (owl), first page of its season.
  const pop = page.getByRole('dialog', { name: /new friends wandered/ });
  await expect(pop).toBeVisible();
  await expect(pop.getByText('Orange cat')).toBeVisible();
  await expect(pop.getByText('Owl')).toBeVisible();
  await shot(page, 'delight-unlock');
  await pop.getByRole('button', { name: 'Lovely!' }).click();
  await expect(pop).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('dialog', { name: /new friend/ })).toHaveCount(0);

  // In the drawer: the orange cat is usable, the deer still a silhouette with a hint.
  await page.getByRole('button', { name: 'Decorate' }).click();
  const tray = page.getByRole('region', { name: 'Decorate this page' });
  await expect(tray.getByText(/of 31 friends found/)).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Add Orange cat sticker' })).toBeVisible();
  await tray.getByRole('radio', { name: 'Woodland' }).click();
  await tray.getByRole('button', { name: /Locked sticker\. Grow 25 flowers/ }).click();
  await expect(tray.getByRole('status')).toContainText('Grow 25 flowers');
  await shot(page, 'delight-drawer');
});

test('the sunshine jar pulls out a note from the past', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Garden and jar' })
    .getByRole('button', { name: 'Sunshine jar' })
    .click();
  const note = page.getByRole('dialog', { name: 'A note from your past self' });
  await expect(note).toBeVisible();
  await expect(note.getByText('Cocoa and a good book')).toBeVisible();
  await shot(page, 'delight-jar');
  await note.getByRole('button', { name: 'Close' }).click();
  await expect(note).toHaveCount(0);
  // Using the jar for the first time unlocks the firefly jar sticker.
  await expect(
    page.getByRole('dialog', { name: /new friend/ }).getByText('Firefly jar'),
  ).toBeVisible();
});

test('a low-mood entry gently offers the jar', async ({ page }) => {
  await addGratitude(page, daysAgo(1), 'Got through a hard day', 1);
  const offer = page.getByRole('complementary', { name: 'A little sunshine' });
  await expect(offer).toBeVisible();
  await offer.getByRole('button', { name: 'Not now' }).click();
  await expect(offer).toHaveCount(0);
});

test('the mood garden grows a flower for each written day', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Mood garden' }).click();
  await expect(page).toHaveURL('/garden');
  await expect(page.getByRole('heading', { name: 'Mood garden' })).toBeVisible();
  await expect(page.getByText(/2 flowers so far/)).toBeVisible();
  const flower = page.getByRole('link', { name: /Cocoa and a good book/ });
  await flower.hover();
  await expect(page.getByRole('tooltip').filter({ hasText: 'Cocoa' })).toBeVisible();
  // Drawn above the garden's scrolling box, so a flower near the edge isn't clipped.
  const tip = await page.getByRole('tooltip').boundingBox();
  const garden = await page.locator('.wood-scroll').filter({ has: flower }).boundingBox();
  expect(tip!.x).toBeGreaterThanOrEqual(0);
  expect(tip!.x + tip!.width).toBeLessThanOrEqual(1440);
  expect(tip!.y).toBeGreaterThan(garden!.y);
  await shot(page, 'delight-garden');
  await flower.click();
  await expect(page).toHaveURL(`/journal/${past}`);
});

test('nature sounds follow a switch in the comfort panel', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Sound & comfort settings' }).click();
  const panel = page.getByRole('dialog', { name: 'Sound & comfort' });
  await panel.getByText('Nature sounds', { exact: true }).click(); // the switch's label
  await expect(page.locator('html')).toHaveAttribute('data-nature', 'playing');
  await panel.getByText('Nature sounds', { exact: true }).click(); // the switch's label
  await expect(page.locator('html')).toHaveAttribute('data-nature', 'off');
  expect(errors).toEqual([]);
});

test('in the meadow: the toy basket, the jar on the log and the big tree', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?scene=1');
  await page.getByRole('button', { name: 'Toy basket' }).click();
  const basket = page.getByRole('dialog', { name: 'Toy basket' });
  await expect(basket).toBeVisible();
  const toys = basket.locator('[data-toy]');
  expect(await toys.count()).toBeGreaterThan(0);

  // Drag the first toy out into the meadow.
  const first = await toys.first().boundingBox();
  await page.mouse.move(first!.x + 20, first!.y + 20);
  await page.mouse.down();
  await page.mouse.move(700, 780, { steps: 8 });
  await page.mouse.move(760, 800, { steps: 4 });
  await shot(page, 'delight-toy-drag');
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await shot(page, 'delight-toy');

  await page.getByRole('button', { name: 'Shake the tree' }).click();
  await page.getByRole('button', { name: 'Open the sunshine jar' }).click();
  await expect(page.getByRole('dialog', { name: /past self|sunshine jar/ })).toBeVisible();
  expect(errors).toEqual([]);
});
