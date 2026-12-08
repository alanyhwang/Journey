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

test('the journal can be dragged around by its top band, and remembers where', async ({ page }) => {
  await page.goto(`/journal/${newer}`);
  const journal = page.getByTestId('journal');
  const band = journal.locator('header[data-drag-handle]');
  const before = await journal.boundingBox();
  const grab = await band.boundingBox();
  if (!before || !grab) throw new Error('journal not laid out');

  // Drag from an empty bit of the band (left of the date plate).
  const x = grab.x + 80;
  const y = grab.y + grab.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y + 50, { steps: 6 });
  await page.mouse.up();
  // The move lands on the next animation frame: wait for it rather than reading at once.
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x - 60, 0);
  await expect.poll(async () => (await journal.boundingBox())?.y).toBeCloseTo(before.y + 50, 0);

  // It stays there across pages and reloads.
  await page.getByRole('link', { name: /Previous written day/ }).click();
  await expect(page).toHaveURL(`/journal/${older}`);
  await page.reload();
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x - 60, 0);

  // Keyboard: the grip nudges it; Home puts it back.
  const grip = page.getByRole('button', { name: /Move the journal/ });
  await grip.focus();
  await grip.press('ArrowRight');
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x - 44, 0);
  await grip.press('Home');
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x, 0);

  // Double-clicking the band also puts it back.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x + 40, 0);
  await band.dblclick({ position: { x: 80, y: grab.height / 2 } });
  await expect.poll(async () => (await journal.boundingBox())?.x).toBeCloseTo(before.x, 0);
});

test('cozy ambient music: off by default, one click to play, remembered, no errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const music = page.getByRole('button', { name: 'Ambient music' });
  await expect(music).toHaveAttribute('aria-pressed', 'false');

  await music.click(); // a click also unlocks audio in the browser
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-ambient', 'playing');

  // Remembered: after a reload it starts again with the first click anywhere.
  await page.reload();
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await page.locator('main').click({ position: { x: 5, y: 5 }, force: true });
  await expect(page.locator('html')).toHaveAttribute('data-ambient', 'playing');

  // The comfort panel has its volume; the button turns it off.
  await page.getByRole('button', { name: 'Sound & comfort settings' }).click();
  const panel = page.getByRole('dialog', { name: 'Sound & comfort' });
  await expect(panel.getByRole('switch', { name: 'Ambient music' })).toBeChecked();
  await expect(panel.getByRole('slider', { name: 'Music volume' })).toBeEnabled();
  await music.click();
  await expect(page.locator('html')).toHaveAttribute('data-ambient', 'off');
  expect(errors).toEqual([]);
});
