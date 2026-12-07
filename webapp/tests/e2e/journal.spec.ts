import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/** Phase 1 journal flows, end to end (plan §10 phase 1). Runs serially on one test database. */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const todayUtc = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

const gratitudePage = (page: Page) => page.getByRole('region', { name: 'Gratitude' });
const reframePage = (page: Page) => page.getByRole('region', { name: 'Reframes' });

test('opens on today with a fresh page', async ({ page }) => {
  await page.goto('/journal');
  await expect(page).toHaveURL(`/journal/${todayUtc()}`);
  await expect(page.getByText('Today', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('A fresh page for today. What made you smile?')).toBeVisible();
});

test('adds, edits, deletes and undoes a gratitude entry', async ({ page }) => {
  await page.goto(`/journal/${todayUtc()}`);
  const left = gratitudePage(page);

  // Add with a 4-flower mood.
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left
    .getByPlaceholder('Something small that made you smile…')
    .fill('Warm soup on a rainy day');
  await left.getByRole('button', { name: '4 flowers' }).click();
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText('Warm soup on a rainy day')).toBeVisible();
  await expect(left.getByRole('img', { name: 'Mood 4 of 5 flowers' })).toBeVisible();

  // Edit.
  await left.getByRole('button', { name: 'Edit gratitude' }).click();
  await left.locator('textarea[name="body"]').fill('Warm tomato soup on a rainy day');
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText('Warm tomato soup on a rainy day')).toBeVisible();

  // Delete → undo brings it back.
  await left.getByRole('button', { name: 'Delete gratitude' }).click();
  await left.getByRole('button', { name: 'Yes' }).click();
  await expect(left.getByText('Warm tomato soup on a rainy day')).toHaveCount(0);
  // The undo toast (filtered by text: Next's dev indicator is a status element too).
  await expect(page.getByRole('status').filter({ hasText: 'Gratitude deleted.' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(left.getByText('Warm tomato soup on a rainy day')).toBeVisible();
});

test('shows validation errors instead of saving an empty entry', async ({ page }) => {
  await page.goto(`/journal/${todayUtc()}`);
  const left = gratitudePage(page);
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  const box = left.getByPlaceholder('Something small that made you smile…');
  await box.fill('   ');
  // Bypass the browser's `required` check to exercise server-side validation.
  await box.evaluate((el) => el.removeAttribute('required'));
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByRole('alert')).toContainText('can’t be empty');
});

test('saves a reframe as a draft, then completes it', async ({ page }) => {
  await page.goto(`/journal/${todayUtc()}`);
  const right = reframePage(page);

  await right.getByRole('button', { name: 'Add reframe' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reframe a hard moment' });
  await expect(dialog).toBeVisible();
  await dialog
    .getByPlaceholder('Just the facts, like a camera would see it…')
    .fill('My presentation got cut short');
  await dialog.getByText('anxious', { exact: true }).click();
  await dialog
    .getByRole('group', { name: 'Mood right then' })
    .getByRole('button', { name: '2 flowers' })
    .click();
  await dialog
    .getByPlaceholder('The thought that showed up, word for word…')
    .fill('She thinks my work isn’t good enough');
  await dialog.getByRole('button', { name: 'Save reframe' }).click();

  await expect(dialog).toBeHidden();
  await expect(right.getByText('Draft')).toBeVisible();
  await expect(right.getByText('My presentation got cut short')).toBeVisible();

  // Re-open and finish it.
  await right.getByRole('button', { name: /Open reframe: My presentation/ }).click();
  const edit = page.getByRole('dialog', { name: 'Your reframe' });
  await expect(edit.locator('textarea[name="situation"]')).toHaveValue(
    'My presentation got cut short',
  );
  await edit
    .getByPlaceholder('What would you tell a friend in this situation?')
    .fill('We ran out of time. She asked for my slides, so she wants to see them.');
  await edit
    .getByRole('group', { name: '5 · How do you feel now?' })
    .getByRole('button', { name: '4 flowers' })
    .click();
  await edit.getByRole('button', { name: 'Save reframe' }).click();

  await expect(edit).toBeHidden();
  await expect(right.getByText('Reframed')).toBeVisible();
  await expect(right.getByText('Mood 2 → 4')).toBeVisible();
  await expect(right.getByText('anxious')).toBeVisible();
});

test('backfills a past date and flips between written days', async ({ page }) => {
  const past = daysAgo(9);
  await page.goto(`/journal/${past}`);
  await expect(page.getByText(/Write about .+\?/)).toBeVisible();

  const left = gratitudePage(page);
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left
    .getByPlaceholder('Something small that made you smile…')
    .fill('A long phone call with Mum');
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText('A long phone call with Mum')).toBeVisible();

  // From today, "previous written day" leads back to the backfilled page.
  await page.goto(`/journal/${todayUtc()}`);
  await page.getByRole('link', { name: /Previous written day/ }).click();
  await expect(page).toHaveURL(`/journal/${past}`);
  await expect(gratitudePage(page).getByText('A long phone call with Mum')).toBeVisible();

  // …and "Today" brings us back.
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page).toHaveURL(`/journal/${todayUtc()}`);
});

test('never opens a future page', async ({ page }) => {
  await page.goto('/journal/2099-01-01');
  await expect(page).toHaveURL(`/journal/${todayUtc()}`);
});
