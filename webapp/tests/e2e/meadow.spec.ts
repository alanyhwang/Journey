import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const today = () => new Date().toISOString().slice(0, 10);
const midApril = () => {
  const now = new Date();
  const year = now.getUTCFullYear();
  return `${today() >= `${year}-04-15` ? year : year - 1}-04-15`;
};
const meadow = (page: Page) => page.getByTestId('meadow');
const weight = (page: Page, season: string) =>
  meadow(page).evaluate(
    (el, s) => Number(getComputedStyle(el).getPropertyValue(`--w-${s}`)),
    season,
  );

test('the meadow follows the open day, then the month browsed to', async ({ page }) => {
  await page.goto(`/journal/${midApril()}`);
  await expect.poll(() => weight(page, 'spring'), { timeout: 10_000 }).toBeGreaterThan(0.8);
  await expect(page.locator('[data-animal="bunny"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Next month' }).click();
  await page.getByRole('button', { name: 'Next month' }).click();
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect.poll(() => weight(page, 'summer'), { timeout: 10_000 }).toBeGreaterThan(0.8);
  await expect(page.locator('[data-animal="corgi"]')).toHaveCount(1);
  await expect(page.locator('[data-animal="bunny"]')).toHaveCount(0);
});

test('scene mode puts the calendar on the tree and the journal on the blanket', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enjoy the meadow' }).click();
  await expect(page).toHaveURL(/scene=1/);
  await expect(page.locator('main > aside')).toHaveAttribute('inert', '');

  await page.getByRole('button', { name: 'Open the calendar' }).click({ force: true });
  await expect(page.getByRole('button', { name: 'Enjoy the meadow' })).toBeVisible();
  await expect(page).not.toHaveURL(/scene=1/);
  await expect(page.locator('main > aside')).not.toHaveAttribute('inert', '');

  await page.getByRole('button', { name: 'Enjoy the meadow' }).click();
  await page.getByRole('button', { name: 'Open the journal' }).click({ force: true });
  await expect(page).toHaveURL(`/journal/${today()}`);
  await expect(page.getByRole('button', { name: 'Enjoy the meadow' })).toBeVisible();
});

test('petting an animal makes it react with a heart', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?scene=1');
  const animal = page.getByRole('button', { name: /^Pet the / }).first();
  await animal.click({ force: true });
  await expect(page.locator('.heart')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('stroking a cat back and forth makes it purr with a heart', async ({ page }) => {
  await page.goto(`/journal/${midApril()}`);
  const cat = page.locator('[data-animal="siamese"]');
  await expect(cat).toHaveCount(1);
  const box = (await cat.boundingBox())!;
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  for (let i = 0; i < 12; i++) await page.mouse.move(middle.x + (i % 2 ? 12 : -12), middle.y);
  await expect(cat.locator('.heart').first()).toBeAttached();
});

test('the meadow quiets down while you write, and wakes up after', async ({ page }) => {
  await page.goto(`/journal/${today()}`);
  await expect(page.getByRole('button', { name: /^Pet the / }).first()).toBeAttached();
  await expect(meadow(page)).not.toHaveClass(/meadow-dim/);

  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await expect(meadow(page)).toHaveClass(/meadow-dim/);
  await expect(page.getByRole('button', { name: /^Pet the / })).toHaveCount(0);

  await left.getByRole('button', { name: 'Cancel' }).click();
  await expect(meadow(page)).not.toHaveClass(/meadow-dim/);
  await expect(page.getByRole('button', { name: /^Pet the / }).first()).toBeAttached();
});

test('“Hide meadow animals” removes them, and it sticks', async ({ page }) => {
  await page.goto('/?scene=1');
  await expect(page.locator('[data-animal]').first()).toBeAttached();

  await page.getByRole('button', { name: 'Sound & comfort settings' }).click();
  const panel = page.getByRole('dialog', { name: 'Sound & comfort' });
  await panel.getByText('Hide meadow animals').click();
  await expect(page.locator('[data-animal]')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('[data-animal]')).toHaveCount(0);
});
