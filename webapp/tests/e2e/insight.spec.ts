import { expect, test, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const today = new Date().toISOString().slice(0, 10);
const month = today.slice(0, 7);
const firstOfMonth = `${month}-01`;
const SHOTS = process.env.INSIGHT_SHOTS;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

async function dismissCelebration(page: Page) {
  const pop = page.getByRole('dialog', { name: /new friends? wandered/ });
  if (await pop.isVisible()) await pop.getByRole('button', { name: 'Lovely!' }).click();
}

test('tags come from #hashtags and chips, and open a search', async ({ page }) => {
  await page.goto(`/journal/${firstOfMonth}`);
  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left
    .getByPlaceholder('Something small that made you smile…')
    .fill('Pancakes with #Family on a snowy morning');
  await left.getByRole('button', { name: '5 flowers' }).click();
  const tagBox = left.getByLabel(/^Tags/);
  await tagBox.fill('cozy');
  await tagBox.press('Enter');
  await expect(left.getByText('#cozy')).toBeVisible();
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText('Pancakes with #Family')).toBeVisible();
  await dismissCelebration(page);

  const chips = left.getByRole('list', { name: 'Tags' });
  await expect(chips.getByRole('link')).toHaveText(['#cozy', '#family']);
  await chips.getByRole('link', { name: '#cozy' }).click();
  await expect(page).toHaveURL('/search?tag=cozy');
  await expect(
    page.getByRole('list', { name: 'Search results' }).locator(':scope > li'),
  ).toHaveCount(1);
});

test('a reframe with a thinking trap picked by hand', async ({ page }) => {
  await page.goto(`/journal/${firstOfMonth}`);
  await dismissCelebration(page);
  const right = page.getByRole('region', { name: 'Reframes' });
  await right
    .getByRole('button', { name: /Add reframe|Reframe a hard moment/ })
    .first()
    .click();
  const panel = page.getByRole('dialog', { name: 'Reframe a hard moment' });
  await panel.getByPlaceholder(/Just the facts/).fill('My friend didn’t reply to my message');
  await panel.getByPlaceholder(/The thought that showed up/).fill('She must be annoyed with me');
  await panel.getByText('Mind reading', { exact: true }).click();
  await panel.getByPlaceholder(/What would you tell a friend/).fill('She’s probably just busy');
  await panel
    .getByRole('group', { name: 'Mood right then' })
    .getByRole('button', { name: '1 flower' })
    .click();
  await panel
    .getByRole('group', { name: '5 · How do you feel now?' })
    .getByRole('button', { name: '4 flowers' })
    .click();
  await panel.getByRole('button', { name: 'Save reframe' }).click();
  await expect(panel).toBeHidden();
  await expect(right.getByText('Mind reading')).toBeVisible();
});

test('search finds words as you type, with highlights and filters', async ({ page }) => {
  await page.goto('/');
  await dismissCelebration(page);
  await page
    .getByRole('navigation', { name: 'Desk shelf' })
    .getByRole('link', { name: 'Search' })
    .click();
  const box = page.getByRole('searchbox');
  await box.fill('pancak');
  await expect(page).toHaveURL(/q=pancak/);
  const results = page.getByRole('list', { name: 'Search results' });
  await expect(results.locator(':scope > li')).toHaveCount(1);
  await expect(results.locator('mark')).toHaveText('Pancakes');
  await shot(page, 'insight-search');

  await box.fill('busy');
  await expect(results.getByText('Reframe')).toBeVisible();
  await page.getByRole('radio', { name: 'Gratitude' }).click();
  await expect(page.getByText('Nothing matches that yet')).toBeVisible();
});

test('insights show the traps you notice and your own kinder thoughts', async ({ page }) => {
  await page.goto('/insights');
  await dismissCelebration(page);
  await expect(page.getByRole('heading', { name: 'The traps you notice most' })).toBeVisible();
  const card = page.getByRole('article', { name: 'Mind reading' });
  await expect(card.getByText('She’s probably just busy')).toBeVisible();
  await expect(card.getByText(/mood \+3/)).toBeVisible();
  await shot(page, 'insight-insights');
});

test('the month in review: from the calendar, the book, and an AI note on request', async ({
  page,
}) => {
  await page.goto(`/journal/${firstOfMonth}`);
  await dismissCelebration(page);
  await page.getByRole('link', { name: / in review$/ }).click();
  await expect(page).toHaveURL(`/recap/${month}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('so far…');
  await expect(page.getByText('days written')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'What stood out' }).getByText(/pancakes/),
  ).toBeVisible();

  const note = page.getByRole('region', { name: 'A note from Journey' });
  await note.getByRole('button', { name: /Write a note about this month/ }).click();
  await expect(note.getByText(/You spent this month noticing/)).toBeVisible();
  await shot(page, 'insight-recap');

  await page.goto('/');
  await page.getByRole('link', { name: /so far…/ }).click();
  await expect(page).toHaveURL(`/recap/${month}`);
});

test('a cloud month note asks before sending gratitude, every time', async ({ page }) => {
  await page.goto('/settings');
  await dismissCelebration(page);
  const settings = page.getByRole('region', { name: 'Settings' });
  await expect(settings.getByText(/never reads gratitude/)).toHaveCount(0);
  await settings.getByRole('radio', { name: /^OpenAI/ }).check();
  await expect(settings.getByText(/asks you first if they include gratitude/)).toBeVisible();
  await settings.getByRole('button', { name: 'I agree, use OpenAI' }).click();
  await expect(settings.getByText('✓ Ready.')).toBeVisible();

  await page.goto(`/recap/${month}`);
  const note = page.getByRole('region', { name: 'A note from Journey' });
  const consent = note.getByRole('group', { name: 'Send gratitude entries to OpenAI?' });
  await expect(note.getByText(/^Written by/)).toHaveText('Written by mock-journey');

  await note.getByRole('button', { name: 'Write it again' }).click();
  await expect(consent).toContainText('including 1 gratitude entry');
  await expect(consent.getByRole('button', { name: 'Send and write' })).toBeInViewport({
    ratio: 1,
  });
  await expect(consent).toBeFocused();
  await shot(page, 'insight-gratitude-consent');
  await consent.getByRole('button', { name: 'Not now' }).click();
  await expect(consent).toBeHidden();
  await expect(note.getByText(/^Written by/)).toHaveText('Written by mock-journey');

  await note.getByRole('button', { name: 'Write it again' }).click();
  await consent.getByRole('button', { name: 'Send and write' }).click();
  await expect(consent).toBeHidden();
  await expect(note.getByText(/^Written by/)).toHaveText('Written by mock-cloud');

  await note.getByRole('button', { name: 'Write it again' }).click();
  await expect(consent).toBeVisible();
});
