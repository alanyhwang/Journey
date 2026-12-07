import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/** Phase 4: the seasonal meadow, its animals, scene mode, and comfort options. */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const year = new Date().getUTCFullYear();
const today = () => new Date().toISOString().slice(0, 10);
const meadow = (page: Page) => page.getByTestId('meadow');
const weight = (page: Page, season: string) =>
  meadow(page).evaluate(
    (el, s) => Number(getComputedStyle(el).getPropertyValue(`--w-${s}`)),
    season,
  );

test('the meadow follows the calendar month', async ({ page }) => {
  await page.goto(`/?month=${year}-04`);
  // A month shows as its middle: mid-April is 5/6 spring, already easing towards summer.
  await expect.poll(() => weight(page, 'spring'), { timeout: 10_000 }).toBeGreaterThan(0.8);
  await expect(page.locator('[data-animal="bunny"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Next month' }).click(); // May
  await page.getByRole('button', { name: 'Next month' }).click(); // June
  await page.getByRole('button', { name: 'Next month' }).click(); // July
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
  await expect(page.locator('main > div').first()).toHaveAttribute('inert', '');

  // Click the little calendar hanging on the tree → the calendar comes back.
  await page.getByRole('button', { name: 'Open the calendar' }).click({ force: true });
  await expect(page.getByRole('button', { name: 'Enjoy the meadow' })).toBeVisible();
  await expect(page).not.toHaveURL(/scene=1/);

  // …and the book on the picnic blanket opens today's page.
  await page.getByRole('button', { name: 'Enjoy the meadow' }).click();
  await page.getByRole('button', { name: 'Open today’s journal page' }).click({ force: true });
  await expect(page).toHaveURL(`/journal/${today()}`);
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

test('the open journal dims the meadow, and Close book returns to it', async ({ page }) => {
  await page.goto(`/journal/${today()}`);
  await expect(meadow(page)).toHaveClass(/meadow-dim/);
  await expect(page.getByRole('button', { name: /^Pet the / })).toHaveCount(0); // not interactive

  await page.getByRole('link', { name: 'Close book' }).click();
  await expect(page).toHaveURL(/scene=1/);
  await expect(page.getByRole('button', { name: 'Show calendar & journal' })).toBeVisible();
  await expect(meadow(page)).not.toHaveClass(/meadow-dim/);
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
