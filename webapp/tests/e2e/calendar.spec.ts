import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/**
 * The desk's sidebar: welcome, happy reminder and the month calendar beside the journal
 * (plan §3.1, §3.2, §3.8).
 * Runs first (alphabetical) on a fresh test database, serially.
 */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const iso = (d: Date) => d.toISOString().slice(0, 10);
const today = () => iso(new Date());
const shiftMonths = (months: number, day?: number) => {
  const d = new Date();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day ?? d.getUTCDate(), last));
  return iso(target);
};
const monthTitle = (date: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(
    new Date(`${date}T00:00:00Z`),
  );

async function addGratitude(page: Page, date: string, text: string, flowers: number) {
  await page.goto(`/journal/${date}`);
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left.getByPlaceholder('Something small that made you smile…').fill(text);
  await left.getByRole('button', { name: `${flowers} flowers` }).click();
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText(text)).toBeVisible();
}

const calendar = (page: Page) => page.getByRole('region', { name: 'Calendar' });
const monthHeading = (page: Page, date: string) =>
  calendar(page).getByRole('heading', { name: monthTitle(date) });

test('welcomes a brand-new journal, with no reminder yet', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Welcome to your journal, Friend!' }),
  ).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Happy reminder' })).toHaveCount(0);
  await expect(monthHeading(page, today())).toBeVisible();
  await expect(calendar(page).getByText('This month')).toBeVisible();
  // Today's journal page is open right beside the calendar.
  await expect(page.getByText('A fresh page for today. What made you smile?')).toBeVisible();
});

test('shows a happy reminder from exactly a year ago, once you have one', async ({ page }) => {
  const yearAgo = shiftMonths(-12);
  await addGratitude(page, yearAgo, 'Building a snowman with my sister', 5);

  await page.goto('/');
  const welcome = page.getByRole('heading', { name: 'Great to see you again today, Friend!' });
  const note = page.getByRole('complementary', { name: 'Happy reminder' });
  await expect(note).toContainText('One year ago today, you were grateful for…');
  await expect(note).toContainText('Building a snowman with my sister');
  await expect(welcome).toHaveCount(0); // one note at a time: the reminder wins

  // Reloading keeps the same reminder.
  await page.reload();
  await expect(note).toContainText('Building a snowman with my sister');

  await note.getByRole('link', { name: 'Open that day →' }).click();
  await expect(page).toHaveURL(`/journal/${yearAgo}`);
  await expect(monthHeading(page, yearAgo)).toBeVisible(); // the calendar follows

  // It can be put away, and the welcome note takes its place.
  await note.getByRole('button', { name: 'Dismiss reminder' }).click();
  await expect(note).toHaveCount(0);
  await expect(welcome).toBeVisible();
});

test('marks written days with a mood flower and opens them', async ({ page }) => {
  await addGratitude(page, today(), 'Sunshine through the kitchen window', 5);

  await page.goto('/');
  const todayCell = calendar(page).getByRole('link', { name: /: 1 entry, mood 5 of 5$/ });
  await expect(todayCell).toBeVisible();
  await expect(todayCell).toHaveAttribute('aria-current', 'date'); // the open page
  await todayCell.click();
  await expect(page).toHaveURL(`/journal/${today()}`);
  await expect(page.getByText('Sunshine through the kitchen window')).toBeVisible();
});

test('flips months (buttons, keyboard) and opens a blank past day to backfill', async ({
  page,
}) => {
  const lastMonth = shiftMonths(-1, 15);
  await page.goto('/');

  await calendar(page).getByRole('button', { name: 'Previous month' }).click();
  await expect(monthHeading(page, lastMonth)).toBeVisible();

  // Keyboard: → goes forward again, ← back.
  await calendar(page).getByRole('button', { name: 'Previous month' }).press('ArrowRight');
  await expect(monthHeading(page, today())).toBeVisible();
  await calendar(page).getByRole('button', { name: 'Next month' }).press('ArrowLeft');
  await expect(monthHeading(page, lastMonth)).toBeVisible();
  await expect(calendar(page).getByRole('button', { name: 'Back to this month' })).toBeVisible();

  const day15 = calendar(page).getByRole('link', { name: /15: no entries yet$/ });
  await day15.click();
  await expect(page).toHaveURL(`/journal/${lastMonth}`);
  await expect(page.getByText(/Write about .+\?/)).toBeVisible();
  await expect(day15).toHaveAttribute('aria-current', 'date');

  // The journal's Today button turns back, and the calendar follows to this month.
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page).toHaveURL(`/journal/${today()}`);
  await expect(monthHeading(page, today())).toBeVisible();
});

test('future days are greyed out and cannot be opened', async ({ page }) => {
  await page.goto('/');
  await calendar(page).getByRole('button', { name: 'Next month' }).click();
  await expect(monthHeading(page, shiftMonths(1, 1))).toBeVisible();
  const grid = calendar(page).getByRole('grid');
  await expect(grid.getByRole('link')).toHaveCount(0);
  await expect(grid.locator('[aria-disabled="true"]').first()).toBeVisible();
});
