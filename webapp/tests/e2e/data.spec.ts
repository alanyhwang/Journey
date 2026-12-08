import { readFile, writeFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

/** Phase 9: your data — JSON backup and import, and the printable journal (PDF). */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const SHOTS = process.env.DATA_SHOTS;

async function addGratitude(page: Page, date: string, text: string) {
  await page.goto(`/journal/${date}`);
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left.getByPlaceholder('Something small that made you smile…').fill(text);
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText(text)).toBeVisible();
}

test('downloads a JSON backup and imports it again safely', async ({ page }, info) => {
  await addGratitude(page, daysAgo(2), 'Warm socks #cozy');
  await addGratitude(page, daysAgo(1), 'A long phone call with Gran');

  await page.goto('/settings');
  const data = page.getByRole('region', { name: 'Your data' });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    data.getByRole('link', { name: 'Download a backup (JSON)' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^journey-\d{4}-\d{2}-\d{2}\.json$/);
  const file = info.outputPath('backup.json');
  await download.saveAs(file);
  const json = JSON.parse(await readFile(file, 'utf8'));
  expect(json).toMatchObject({ format: 'journey-export', version: 1 });
  expect(json.days).toHaveLength(2);
  expect(json.days[0].entries[0]).toMatchObject({ body: 'Warm socks #cozy', tags: ['cozy'] });

  // Importing your own backup changes nothing.
  await data.getByLabel('Import a backup').setInputFiles(file);
  await expect(data.getByRole('status')).toContainText('Imported 0 entries');
  await expect(data.getByRole('status')).toContainText('2 you already had');

  // A backup with a new day adds it.
  json.days.push({
    date: daysAgo(5),
    entries: [
      {
        id: '0b7d5b52-4a39-4f62-9b8f-6a3e7a1c2d11',
        type: 'gratitude',
        body: 'Imported: snow on the roofs',
        moodRating: 4,
        position: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: ['winter'],
      },
    ],
    decorations: [],
  });
  const bigger = info.outputPath('bigger.json');
  await writeFile(bigger, JSON.stringify(json));
  await data.getByLabel('Import a backup').setInputFiles(bigger);
  await expect(data.getByRole('status')).toContainText('Imported 1 entry on 1 day');
  await page.goto(`/journal/${daysAgo(5)}`);
  await expect(page.getByText('Imported: snow on the roofs')).toBeVisible();

  // Not a Journey file: a friendly refusal.
  const junk = info.outputPath('junk.json');
  await writeFile(junk, JSON.stringify({ hello: 'world' }));
  await page.goto('/settings');
  await page.getByLabel('Import a backup').setInputFiles(junk);
  await expect(page.getByRole('region', { name: 'Your data' }).getByRole('alert')).toContainText(
    'isn’t a Journey export',
  );
});

test('the import route refuses other websites', async ({ request }) => {
  const response = await request.post('/api/import', {
    headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
    data: { format: 'journey-export' },
  });
  expect(response.status()).toBe(403);
});

test('the printable journal lays out every day and prints to PDF', async ({ page }, info) => {
  await page.goto('/settings');
  await page.getByRole('link', { name: 'Printable journal (PDF)' }).click();
  await expect(page).toHaveURL('/print');
  await expect(page.getByRole('heading', { name: 'Journey', level: 1 })).toBeVisible();
  await expect(page.getByText('3 days · 3 entries')).toBeVisible();
  await expect(page.getByText('Warm socks #cozy')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/print-screen.png`, fullPage: true });

  // Only a range.
  await page.getByLabel('From').fill(daysAgo(2));
  await page.getByRole('button', { name: 'Show' }).click();
  await expect(page.getByText('2 days · 2 entries')).toBeVisible();

  // On paper the meadow and the controls are gone.
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('meadow')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print / Save as PDF' })).toBeHidden();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/print-paper.png`, fullPage: true });
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  await writeFile(info.outputPath('journal.pdf'), pdf);
  if (SHOTS) await writeFile(`${SHOTS}/journal.pdf`, pdf);
});
