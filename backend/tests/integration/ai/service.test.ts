import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  getAiStatus,
  reflectOnMoment,
  suggestReframes,
  testAiConnection,
  type ReflectEvent,
} from '../../../src/ai/service';
import { recordCloudConsent, updateAiSettings } from '../../../src/ai/settings';
import { getMonthUsage, recordUsage } from '../../../src/ai/usage';
import type { User } from '../../../src/db/schema';
import {
  createReframeEntry,
  deleteEntry,
  getJournalDay,
  restoreEntry,
} from '../../../src/journal/service';
import { createTestUser, resetDb } from '../../support/db';
import {
  MOCK_MODEL,
  MOCK_REFLECTION,
  MOCK_REFRAMES,
  startMockLlm,
  type MockLlm,
} from '../../support/mock-llm.mjs';

let mock: MockLlm;
let user: User;

beforeAll(async () => {
  mock = await startMockLlm();
  // Read lazily by getEnv() on first use — set before anything asks.
  process.env.LLM_PROVIDER = 'local';
  process.env.LOCAL_LLM_BASE_URL = mock.url;
  delete process.env.LOCAL_LLM_MODEL;
  // OpenAI "configured" but pointing nowhere real: for consent/cap checks only (no calls).
  process.env.OPENAI_API_KEY = 'test-key';
  process.env.OPENAI_MODEL = 'gpt-test-mini';
  process.env.OPENAI_BASE_URL = 'https://openai.invalid/v1';
  delete process.env.ANTHROPIC_API_KEY;
});

afterAll(async () => {
  await mock.close();
});

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('America/New_York');
  mock.requests.length = 0;
});

const moment = {
  situation: 'My presentation got cut short and my manager left early',
  emotions: ['anxious'],
  automaticThought: 'Everyone thinks I’m boring',
  moodBefore: 2,
};

async function reflect(input: unknown): Promise<ReflectEvent[]> {
  const events: ReflectEvent[] = [];
  await reflectOnMoment(user, input, (e) => events.push(e));
  return events;
}

describe('AI status', () => {
  it('follows .env by default: the local server, ready, text stays home', async () => {
    const status = await getAiStatus(user);
    expect(status).toMatchObject({
      ready: true,
      enabled: true,
      provider: 'local',
      followingEnv: true,
      isLocal: true,
      needsConsent: false,
      model: null, // the server's first model is used
    });
    expect(status.providers.find((p) => p.id === 'anthropic')).toMatchObject({
      configured: false,
      missing: expect.stringContaining('ANTHROPIC_API_KEY'),
    });
  });

  it('is off when switched off', async () => {
    await updateAiSettings(user, { enabled: false });
    expect(await getAiStatus(user)).toMatchObject({ ready: false, reasonCode: 'off' });
    expect(await reflect(moment)).toEqual([
      { type: 'error', code: 'off', message: expect.any(String) },
    ]);
    expect(mock.requests).toHaveLength(0);
  });

  it('needs consent for a cloud provider — per provider — before sending anything', async () => {
    await updateAiSettings(user, { provider: 'openai' });
    expect(await getAiStatus(user)).toMatchObject({
      ready: false,
      reasonCode: 'needs_consent',
      isLocal: false,
      followingEnv: false,
      model: 'gpt-test-mini',
    });
    await recordCloudConsent(user, 'anthropic'); // consent for a different provider doesn't count
    expect((await getAiStatus(user)).needsConsent).toBe(true);
    await recordCloudConsent(user, 'openai');
    expect(await getAiStatus(user)).toMatchObject({ ready: true, needsConsent: false });
  });

  it('stops cloud use at the monthly cap', async () => {
    await updateAiSettings(user, { provider: 'openai', monthlyTokenCap: 1_000 });
    await recordCloudConsent(user, 'openai');
    await recordUsage(user, 'openai', { inputTokens: 600, outputTokens: 400 });
    expect(await getAiStatus(user)).toMatchObject({ ready: false, reasonCode: 'cap_reached' });
    await updateAiSettings(user, { monthlyTokenCap: null });
    expect((await getAiStatus(user)).ready).toBe(true);
  });

  it('forgets the old model when the provider changes', async () => {
    await updateAiSettings(user, { provider: 'local', model: 'llama-tiny' });
    expect((await getAiStatus(user)).model).toBe('llama-tiny');
    await updateAiSettings(user, { provider: 'openai' });
    expect((await getAiStatus(user)).model).toBe('gpt-test-mini');
  });
});

describe('reflection (step 4)', () => {
  it('streams a short reflection from the model the server serves', async () => {
    const events = await reflect(moment);
    expect(events[0]).toEqual({
      type: 'start',
      provider: 'local',
      model: MOCK_MODEL,
      isLocal: true,
    });
    const streamed = events.filter((e) => e.type === 'text').map((e) => e.text);
    expect(streamed.length).toBeGreaterThan(5); // really streamed, word by word
    expect(streamed.join('')).toBe(MOCK_REFLECTION);
    expect(events.at(-1)).toEqual({
      type: 'done',
      text: MOCK_REFLECTION,
      refused: false,
      message: null,
    });

    const [request] = mock.requests;
    expect(request?.stream).toBe(true);
    expect(request?.messages[0]).toMatchObject({ role: 'system' });
    expect(request?.messages[1]?.content).toContain('Everyone thinks I’m boring');
  });

  it('never sends a crisis to the model: shows resources instead', async () => {
    const events = await reflect({ ...moment, automaticThought: 'I just want to die' });
    expect(events).toEqual([
      {
        type: 'crisis',
        kinds: ['self_harm'],
        resources: expect.arrayContaining([
          expect.objectContaining({ name: '988 Suicide & Crisis Lifeline' }),
        ]),
      },
    ]);
    expect(mock.requests).toHaveLength(0);
  });

  it('continues after the writer says they are safe', async () => {
    const events = await reflect({
      ...moment,
      automaticThought: 'I just want to die',
      acknowledgedSafety: true,
    });
    expect(events.at(-1)).toMatchObject({ type: 'done' });
  });

  it('rejects input without a situation', async () => {
    const events = await reflect({ ...moment, situation: '  ' });
    expect(events).toEqual([{ type: 'error', code: 'invalid', message: expect.any(String) }]);
  });

  it('does not count local tokens', async () => {
    await reflect(moment);
    expect((await getMonthUsage(user)).requests).toBe(0);
  });
});

describe('reframe suggestions (step 5)', () => {
  it('finds the JSON in a chatty reply and keeps only known thinking traps', async () => {
    const result = await suggestReframes(user, {
      ...moment,
      reflection: MOCK_REFLECTION,
      answer: 'Maybe they had another meeting',
    });
    expect(result).toEqual({
      status: 'ok',
      traps: ['mind-reading'],
      reframes: MOCK_REFRAMES,
      provider: 'local',
      model: MOCK_MODEL,
    });
    const messages = mock.requests[0]?.messages ?? [];
    expect(messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(messages[3]?.content).toContain('Maybe they had another meeting');
  });

  it('falls back to plain text after one retry when the reply isn’t valid JSON', async () => {
    const result = await suggestReframes(user, { ...moment, situation: 'BADJSON day' });
    expect(result).toMatchObject({ status: 'fallback', text: expect.stringContaining('kind') });
    expect(mock.requests).toHaveLength(2);
  });

  it('runs the crisis check here too', async () => {
    const result = await suggestReframes(user, { ...moment, answer: 'he hits me' });
    expect(result).toMatchObject({ status: 'crisis', kinds: ['abuse'] });
    expect(mock.requests).toHaveLength(0);
  });
});

describe('connection test and usage', () => {
  it('lists the local server’s models', async () => {
    expect(await testAiConnection(user)).toEqual({
      ok: true,
      message: `Connected to your local AI server · ${MOCK_MODEL}`,
      models: [MOCK_MODEL],
    });
  });

  it('reports a missing configuration without calling anything', async () => {
    expect(await testAiConnection(user, 'anthropic')).toMatchObject({
      ok: false,
      message: expect.stringContaining('ANTHROPIC_API_KEY'),
    });
  });

  it('adds up cloud tokens per month', async () => {
    await recordUsage(user, 'anthropic', { inputTokens: 100, outputTokens: 50 });
    await recordUsage(user, 'anthropic', { inputTokens: 10, outputTokens: 5 });
    await recordUsage(user, 'openai', { inputTokens: 1, outputTokens: 1 });
    expect(await getMonthUsage(user)).toMatchObject({
      inputTokens: 111,
      outputTokens: 56,
      requests: 3,
    });
  });
});

describe('reframes remember the AI help', () => {
  it('saves traps, provider, model and transcript, and undo keeps them', async () => {
    const date = '2026-12-01';
    const transcript = [
      { role: 'assistant' as const, content: MOCK_REFLECTION },
      { role: 'user' as const, content: 'Maybe they were busy' },
    ];
    const created = await createReframeEntry({ ...user, timezone: 'UTC' }, date, {
      situation: moment.situation,
      automaticThought: moment.automaticThought,
      finalReframe: MOCK_REFRAMES[0],
      thinkingTraps: ['mind-reading', 'mind-reading'],
      aiProvider: 'local',
      aiModel: MOCK_MODEL,
      aiTranscript: transcript,
    });
    expect(created.reframe).toMatchObject({
      thinkingTraps: ['mind-reading'],
      aiProvider: 'local',
      aiModel: MOCK_MODEL,
      aiTranscript: transcript,
      status: 'complete',
    });

    const snapshot = await deleteEntry(user, created.id);
    await restoreEntry(user, JSON.parse(JSON.stringify(snapshot)));
    const day = await getJournalDay(user, date);
    expect(day.reframes[0]?.reframe).toMatchObject({
      aiProvider: 'local',
      aiTranscript: transcript,
      thinkingTraps: ['mind-reading'],
    });
  });

  it('rejects unknown thinking traps', async () => {
    await expect(
      // Untyped on purpose: the check under test is the runtime validation.
      createReframeEntry(user, '2026-12-01', {
        situation: 'x',
        thinkingTraps: ['being-a-potato'],
      } as unknown as Parameters<typeof createReframeEntry>[2]),
    ).rejects.toThrow();
  });
});
