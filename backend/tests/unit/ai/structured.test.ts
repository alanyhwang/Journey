import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { providerConfigs } from '../../../src/ai/config';
import { describeMoment, reflectionMessages, suggestionMessages } from '../../../src/ai/prompts';
import { extractJson, generateJson } from '../../../src/ai/structured';
import { THINKING_TRAP_IDS, THINKING_TRAPS } from '../../../src/ai/thinking-traps';
import type { ChatRequest, Completion, LLMProvider } from '../../../src/ai/types';
import { parseEnv } from '../../../src/env';

describe('extractJson', () => {
  it('finds the object inside chatter and code fences', () => {
    expect(extractJson('Sure!\n```json\n{"a": [1, 2]}\n```\nHope that helps')).toEqual({
      a: [1, 2],
    });
  });

  it('returns undefined when there is no valid object', () => {
    expect(extractJson('no json here')).toBeUndefined();
    expect(extractJson('{"broken": ')).toBeUndefined();
  });
});

/** A scripted provider: replies in order; records what it was asked. */
function fakeProvider(replies: string[], supportsJsonSchema = false) {
  const asked: ChatRequest[] = [];
  const provider: LLMProvider = {
    id: 'local',
    isLocal: true,
    supportsJsonSchema,
    model: async () => 'fake',
    async streamChat(request): Promise<Completion> {
      asked.push(request);
      return {
        text: replies.shift() ?? '',
        refused: false,
        usage: { inputTokens: 1, outputTokens: 2 },
      };
    },
    async generateStructured() {
      return { text: '', refused: false, usage: { inputTokens: 5, outputTokens: 5 }, data: null };
    },
    async testConnection() {
      return { ok: true, message: 'ok', models: [] };
    },
  };
  return { provider, asked };
}

const schema = z.object({ reframes: z.array(z.string()) });
const options = { schema, lenient: schema, name: 'test', jsonInstruction: 'JSON PLEASE' };
const request: ChatRequest = { system: 'sys', messages: [{ role: 'user', content: 'Help me' }] };

describe('generateJson (structured output with fallback, plan §5.4)', () => {
  it('asks for JSON in the prompt and validates the reply', async () => {
    const { provider, asked } = fakeProvider(['Here: {"reframes": ["A kinder thought"]}']);
    const result = await generateJson(provider, request, options);
    expect(result.data).toEqual({ reframes: ['A kinder thought'] });
    expect(asked[0]?.messages.at(-1)?.content).toBe('Help me\n\nJSON PLEASE');
  });

  it('retries once with the bad reply and a nudge, then succeeds', async () => {
    const { provider, asked } = fakeProvider(['oops', '{"reframes": ["Second try"]}']);
    const result = await generateJson(provider, request, options);
    expect(result.data).toEqual({ reframes: ['Second try'] });
    expect(asked).toHaveLength(2);
    expect(asked[1]?.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(result.usage).toEqual({ inputTokens: 2, outputTokens: 4 });
  });

  it('gives up after the retry and returns the text for a by-hand fallback', async () => {
    const { provider } = fakeProvider(['still not json', 'nope']);
    const result = await generateJson(provider, request, options);
    expect(result.data).toBeNull();
    expect(result.text).toBe('nope');
  });

  it('falls back to prompted JSON when native output does not validate', async () => {
    const { provider, asked } = fakeProvider(['{"reframes": ["From the fallback"]}'], true);
    const result = await generateJson(provider, request, options);
    expect(result.data).toEqual({ reframes: ['From the fallback'] });
    expect(asked).toHaveLength(1);
    expect(result.usage).toEqual({ inputTokens: 6, outputTokens: 7 }); // native + prompted
  });
});

describe('prompts', () => {
  const context = {
    situation: 'My talk got cut short',
    emotions: ['anxious', 'sad'],
    automaticThought: 'Everyone thinks I’m boring',
    moodBefore: 2,
  };

  it('describe the moment in the writer’s own words', () => {
    const text = describeMoment(context);
    expect(text).toContain('What happened: My talk got cut short');
    expect(text).toContain('How I felt: anxious, sad (mood 2 of 5)');
    expect(text).toContain('Everyone thinks I’m boring');
  });

  it('ask for a short reflection naming traps from the catalog', () => {
    const [message] = reflectionMessages(context);
    expect(message?.content).toContain('under 120 words');
    expect(message?.content).toContain('Mind reading');
  });

  it('carry the reflection and answer into the suggestion request', () => {
    const messages = suggestionMessages({
      ...context,
      reflection: 'It might be mind reading.',
      answer: 'Maybe they were busy',
    });
    expect(messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(messages[2]?.content).toContain('My thoughts on your questions: Maybe they were busy');
    expect(messages[2]?.content).toContain(THINKING_TRAP_IDS.join(', '));
  });

  it('work without a reflection too (AI skipped at step 4)', () => {
    const messages = suggestionMessages({ ...context, reflection: '', answer: '' });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.content).toContain('What happened:');
  });

  it('have a catalog with unique ids', () => {
    expect(new Set(THINKING_TRAPS.map((t) => t.id)).size).toBe(THINKING_TRAPS.length);
  });
});

describe('provider configuration from .env', () => {
  const env = (extra: Record<string, string>) =>
    parseEnv({ DATABASE_URL: 'postgres://x', ...extra });

  it('needs a key for cloud providers, and a model for OpenAI', () => {
    const configs = providerConfigs(env({}));
    expect(configs.anthropic.configured).toBe(false);
    expect(configs.anthropic.missing).toContain('ANTHROPIC_API_KEY');
    expect(configs.anthropic.model).toBe('claude-haiku-5-5');
    expect(providerConfigs(env({ OPENAI_API_KEY: 'k' })).openai.missing).toContain('OPENAI_MODEL');
    expect(providerConfigs(env({ OPENAI_API_KEY: 'k', OPENAI_MODEL: 'm' })).openai.configured).toBe(
      true,
    );
  });

  it('treats the default local server as local and cloud ones as cloud', () => {
    const configs = providerConfigs(env({}));
    expect(configs.local.isLocal).toBe(true);
    expect(configs.anthropic.isLocal).toBe(false);
    expect(configs.openai.isLocal).toBe(false);
  });
});

describe('provider error details', () => {
  it('passes on the provider’s own explanation from an API error body', async () => {
    const { providerErrorDetail } = await import('../../../src/ai/types');
    const body = {
      type: 'error',
      error: { type: 'invalid_request_error', message: 'Your credit balance is too low.' },
    };
    expect(providerErrorDetail(body)).toBe('Your credit balance is too low.');
    expect(providerErrorDetail({ message: 'Model not loaded' })).toBe('Model not loaded');
    expect(providerErrorDetail(undefined)).toBeNull();
    expect(providerErrorDetail({ error: 'nope' })).toBeNull();
  });
});
