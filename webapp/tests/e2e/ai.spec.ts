import { expect, test, type Page } from '@playwright/test';

import {
  MOCK_MODEL,
  MOCK_REFLECTION,
  MOCK_REFRAMES,
} from '../../../backend/tests/support/mock-llm.mjs';
import { resetTestDatabase } from './support/test-db';

/**
 * Phase 5: AI reframing (plan §5), against a mock OpenAI-compatible "local" server
 * (backend/tests/support/mock-llm.mjs) started by playwright.config.ts.
 */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const today = () => new Date().toISOString().slice(0, 10);

async function openNewReframe(page: Page, situation: string, thought: string) {
  await page.goto(`/journal/${today()}`);
  await page
    .getByRole('region', { name: 'Reframes' })
    .getByRole('button', { name: 'Add reframe' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Reframe a hard moment' });
  await dialog.locator('textarea[name="situation"]').fill(situation);
  await dialog.getByText('anxious', { exact: true }).click();
  await dialog.locator('textarea[name="automaticThought"]').fill(thought);
  return dialog;
}

test('reflects, suggests kinder thoughts, and saves what the AI helped with', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const dialog = await openNewReframe(
    page,
    'My presentation got cut short and my manager left early',
    'Everyone thinks I’m boring',
  );

  const helper = dialog.getByRole('region', { name: 'Ask Journey' });
  await expect(helper.getByTestId('ai-provider-badge')).toContainText('stays on this machine');

  // Step 4: a streamed reflection.
  await helper.getByRole('button', { name: 'Reflect with Journey' }).click();
  await expect(helper.getByTestId('ai-reflection')).toHaveText(MOCK_REFLECTION);
  await expect(helper.getByTestId('ai-provider-badge')).toContainText(`Local (${MOCK_MODEL})`);
  await helper.getByPlaceholder('Whatever comes to mind…').fill('Maybe they had another meeting');

  // Step 5: suggestions; use one, then edit it.
  await helper.getByRole('button', { name: 'Suggest kinder thoughts' }).click();
  const suggestions = helper.getByRole('list', { name: 'Suggested reframes' });
  await expect(suggestions.getByRole('listitem')).toHaveCount(3);
  await expect(helper.getByText('Mind reading', { exact: true })).toBeVisible();
  await helper.getByRole('button', { name: `Use this reframe: ${MOCK_REFRAMES[0]}` }).click();
  const final = dialog.locator('textarea[name="finalReframe"]');
  await expect(final).toHaveValue(MOCK_REFRAMES[0] ?? '');
  await final.press('End');
  await final.pressSequentially(' I can ask tomorrow.');

  await dialog.getByRole('button', { name: 'Save reframe' }).click();
  await expect(dialog).toBeHidden();

  const card = page.getByRole('region', { name: 'Reframes' }).getByRole('article').first();
  await expect(card).toContainText('Reframed');
  await expect(card).toContainText('with Journey');
  await expect(card).toContainText('Mind reading');
  await expect(card).toContainText('I can ask tomorrow.');

  // Reopening keeps the reflection and the answer.
  await card.getByRole('button', { name: /Open reframe/ }).click();
  const reopened = page.getByRole('dialog', { name: 'Your reframe' });
  await expect(reopened.getByTestId('ai-reflection')).toHaveText(MOCK_REFLECTION);
  await expect(reopened.getByPlaceholder('Whatever comes to mind…')).toHaveValue(
    'Maybe they had another meeting',
  );
  expect(errors).toEqual([]);
});

test('a crisis pauses the AI and shows support lines; nothing is sent until you continue', async ({
  page,
}) => {
  const dialog = await openNewReframe(page, 'A really bad week', 'I just want to die');
  const helper = dialog.getByRole('region', { name: 'Ask Journey' });
  await helper.getByRole('button', { name: 'Reflect with Journey' }).click();

  const support = helper.getByRole('alert');
  await expect(support).toContainText('You don’t have to carry this alone.');
  await expect(support).toContainText('Find a Helpline');
  await expect(support).toContainText('Nothing was sent to the AI.');
  await expect(helper.getByTestId('ai-reflection')).toHaveCount(0);

  await support.getByRole('button', { name: /I’m safe right now/ }).click();
  await expect(helper.getByTestId('ai-reflection')).toHaveText(MOCK_REFLECTION);
});

test('shows the reply as plain text when it doesn’t come back as suggestions', async ({ page }) => {
  const dialog = await openNewReframe(page, 'BADJSON kind of day', 'Nothing goes right');
  const helper = dialog.getByRole('region', { name: 'Ask Journey' });
  await helper.getByRole('button', { name: 'Just suggest kinder thoughts' }).click();
  await expect(helper.getByTestId('ai-fallback')).toContainText('be kind to yourself');
  // The writer can still finish by hand.
  await dialog.locator('textarea[name="finalReframe"]').fill('Some days are just hard.');
  await dialog.getByRole('button', { name: 'Save reframe' }).click();
  await expect(dialog).toBeHidden();
});

test('settings: test the connection, and switch the AI helper off and on', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sound & comfort settings' }).click();
  await page.getByRole('link', { name: /AI helper & more settings/ }).click();
  await expect(page).toHaveURL('/settings');

  const settings = page.getByRole('region', { name: 'Settings' });
  await expect(settings.getByText('✓ Ready.')).toBeVisible();
  await settings.getByRole('button', { name: 'Test connection' }).click();
  await expect(settings.getByRole('status')).toContainText(
    `Connected to your local AI server · ${MOCK_MODEL}`,
  );
  await expect(settings.getByText('ANTHROPIC_API_KEY')).toBeVisible(); // not configured here

  await settings.getByRole('switch', { name: 'Use the AI helper' }).uncheck();
  await expect(settings.getByText('AI is switched off in settings.')).toBeVisible();

  // With AI off, the reframe panel has no "Ask Journey".
  await settings.getByRole('link', { name: '← Back to the journal' }).click();
  await page
    .getByRole('region', { name: 'Reframes' })
    .getByRole('button', { name: 'Add reframe' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Reframe a hard moment' });
  await expect(dialog.getByRole('textbox').first()).toBeVisible();
  await expect(dialog.getByRole('region', { name: 'Ask Journey' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('/settings');
  await page.getByRole('switch', { name: 'Use the AI helper' }).check();
  await expect(page.getByText('✓ Ready.')).toBeVisible();
});
