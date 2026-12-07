import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/** Phase 3: page turns, comfort settings (sound, calm motion), no errors from the sound engine. */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const older = daysAgo(6);
const newer = daysAgo(2);

// Scoped to the journal: the sidebar's happy reminder may quote the same entry.
const gratitude = (page: Page) => page.getByRole('region', { name: 'Gratitude' });

async function addGratitude(page: Page, date: string, text: string) {
  await page.goto(`/journal/${date}`);
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left.getByPlaceholder('Something small that made you smile…').fill(text);
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText(text)).toBeVisible();
}

async function openComfort(page: Page) {
  await page.getByRole('button', { name: 'Sound & comfort settings' }).click();
  return page.getByRole('dialog', { name: 'Sound & comfort' });
}

test('turns the page forward and back between written days', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await addGratitude(page, older, 'Older page: a walk in the frost');
  await addGratitude(page, newer, 'Newer page: pancakes for breakfast');

  await page.goto(`/journal/${older}`);
  await page.getByRole('link', { name: /Next written day/ }).click();
  const turn = page.getByTestId('page-turn');
  await expect(turn).toHaveClass(/page-turn-forward/);
  await expect(turn).toHaveCount(0); // lands after ~0.8s
  await expect(page).toHaveURL(`/journal/${newer}`);
  await expect(gratitude(page).getByText('Newer page: pancakes for breakfast')).toBeVisible();

  await page.getByRole('link', { name: /Previous written day/ }).click();
  await expect(page.getByTestId('page-turn')).toHaveClass(/page-turn-back/);
  await expect(page.getByTestId('page-turn')).toHaveCount(0);
  await expect(gratitude(page).getByText('Older page: a walk in the frost')).toBeVisible();

  expect(errors).toEqual([]);
});

test('turns to the chosen day when picked in the calendar', async ({ page }) => {
  await page.goto(`/journal/${newer}`);
  if (older.slice(0, 7) !== newer.slice(0, 7)) {
    await page.getByRole('button', { name: 'Previous month' }).click();
  }
  await page
    .getByRole('link', { name: new RegExp(`${Number(older.slice(8))}: 1 entry`) })
    .first()
    .click();
  await expect(page.getByTestId('page-turn')).toHaveClass(/page-turn-back/);
  await expect(gratitude(page).getByText('Older page: a walk in the frost')).toBeVisible();
});

test('comfort settings persist, and typing with sounds on raises no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/journal/${newer}`);

  let panel = await openComfort(page);
  await expect(panel.getByRole('switch', { name: 'Typing sounds' })).toBeChecked();
  await expect(panel.getByRole('radio', { name: 'Pencil on paper' })).toBeChecked();
  await panel.getByRole('radio', { name: 'Typewriter' }).check();
  await panel.getByText('Button sounds').click(); // the visible label toggles the switch
  await expect(panel.getByRole('switch', { name: 'Button sounds' })).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  // Type with typewriter sounds (Enter rings the bell) — nothing should throw.
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left
    .getByPlaceholder('Something small that made you smile…')
    .pressSequentially('Clack clack{Enter}ding', { delay: 20 });
  await left.getByRole('button', { name: 'Cancel' }).click();

  await page.reload();
  panel = await openComfort(page);
  await expect(panel.getByRole('radio', { name: 'Typewriter' })).toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Button sounds' })).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('calm motion switches pages without turning them', async ({ page }) => {
  await page.goto(`/journal/${older}`);
  const panel = await openComfort(page);
  await panel.getByText(/Calm motion/).click();
  await expect(panel.getByRole('switch', { name: /Calm motion/ })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: /Next written day/ }).click();
  await expect(page).toHaveURL(`/journal/${newer}`);
  await expect(gratitude(page).getByText('Newer page: pancakes for breakfast')).toBeVisible();
  await expect(page.getByTestId('page-turn')).toHaveCount(0);
});
