import { expect, test } from '@playwright/test';

/** Every main page of a running Journey opens without errors (read-only). */
const PAGES: [string, RegExp | string][] = [
  ['/', 'Gratitude'],
  ['/garden', 'Mood garden'],
  ['/search', 'Search'],
  ['/insights', 'Insights'],
  ['/settings', 'Your data'],
  ['/print', 'Journey'],
];

test('the health check reports the database up', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok', db: 'up' });
});

for (const [path, text] of PAGES) {
  test(`${path} opens cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
    await expect(page.getByTestId('meadow')).toBeAttached();
    expect(errors).toEqual([]);
  });
}
