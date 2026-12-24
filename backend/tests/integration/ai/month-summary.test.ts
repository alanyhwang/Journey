import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { summarizeMonth } from '../../../src/ai/month-summary';
import { recordCloudConsent, updateAiSettings } from '../../../src/ai/settings';
import { addMonthsToMonth, monthOf, todayIn, type IsoMonth } from '../../../src/dates';
import type { User } from '../../../src/db/schema';
import { createGratitudeEntry, createReframeEntry } from '../../../src/journal/entries';
import { getMonthRecap } from '../../../src/journal/recap';
import { createTestUser, resetDb } from '../../support/db';
import { MOCK_CLOUD_HOST } from '../../support/mock-cloud-host.mjs';
import { MOCK_SUMMARY, startMockLlm, type MockLlm } from '../../support/mock-llm.mjs';

let mock: MockLlm;
let user: User;
let month: IsoMonth;

beforeAll(async () => {
  mock = await startMockLlm();
  process.env.LLM_PROVIDER = 'local';
  process.env.LOCAL_LLM_BASE_URL = mock.url;
  delete process.env.LOCAL_LLM_MODEL;
  process.env.OPENAI_API_KEY = 'test-key';
  process.env.OPENAI_MODEL = 'gpt-test-mini';
  process.env.OPENAI_BASE_URL = mock.url.replace('127.0.0.1', MOCK_CLOUD_HOST);
});

afterAll(async () => {
  await mock.close();
});

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
  month = addMonthsToMonth(monthOf(todayIn('UTC')), -1);
  mock.requests.length = 0;
});

const writeGratitude = (body: string) => createGratitudeEntry(user, `${month}-01`, { body });

async function agreeToCloudReframes() {
  await updateAiSettings(user, { provider: 'openai' });
  await recordCloudConsent(user, 'openai');
}

describe('gratitude entries in a month note', () => {
  it('are not sent to a cloud provider on the strength of the general cloud consent', async () => {
    await writeGratitude('Cocoa and a good book');
    await writeGratitude('A long walk');
    await agreeToCloudReframes();

    expect(await summarizeMonth(user, month, 'Last month')).toEqual({
      status: 'needs_gratitude_consent',
      provider: 'openai',
      providerLabel: 'OpenAI',
      gratitudeCount: 2,
    });
    expect(mock.requests).toHaveLength(0);
    expect((await getMonthRecap(user, month)).summary).toBeNull();
  });

  it('are sent once the writer agrees, for that note only', async () => {
    await writeGratitude('Cocoa and a good book');
    await agreeToCloudReframes();

    expect(await summarizeMonth(user, month, 'Last month', 'openai')).toMatchObject({
      status: 'ok',
      text: MOCK_SUMMARY,
      provider: 'openai',
    });
    expect(mock.requests).toHaveLength(1);
    expect(mock.requests[0]!.messages.at(-1)!.content).toContain('Cocoa and a good book');

    expect(await summarizeMonth(user, month, 'Last month')).toMatchObject({
      status: 'needs_gratitude_consent',
    });
    expect(mock.requests).toHaveLength(1);
  });

  it('need a new yes when the provider changed since the writer agreed', async () => {
    await writeGratitude('Cocoa and a good book');
    await agreeToCloudReframes();

    expect(await summarizeMonth(user, month, 'Last month', 'anthropic')).toMatchObject({
      status: 'needs_gratitude_consent',
      provider: 'openai',
    });
    expect(mock.requests).toHaveLength(0);
  });

  it('do not replace the general cloud consent', async () => {
    await writeGratitude('Cocoa and a good book');
    await updateAiSettings(user, { provider: 'openai' });

    expect(await summarizeMonth(user, month, 'Last month', 'openai')).toMatchObject({
      status: 'error',
      code: 'needs_consent',
    });
    expect(mock.requests).toHaveLength(0);
  });

  it('go to a local model without asking', async () => {
    await writeGratitude('Cocoa and a good book');

    expect(await summarizeMonth(user, month, 'Last month')).toMatchObject({
      status: 'ok',
      provider: 'local',
    });
  });

  it('are not asked about when the month only holds reframes', async () => {
    await createReframeEntry(user, `${month}-01`, {
      situation: 'My talk was cut short',
    });
    await agreeToCloudReframes();

    expect(await summarizeMonth(user, month, 'Last month')).toMatchObject({
      status: 'ok',
      provider: 'openai',
    });
  });
});
