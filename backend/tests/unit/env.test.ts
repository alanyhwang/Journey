import { describe, expect, it } from 'vitest';

import { parseEnv } from '../../src/env';

const base = { DATABASE_URL: 'postgres://journey:journey@localhost:5433/journey' };

describe('parseEnv', () => {
  it('requires DATABASE_URL', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it('applies defaults: AI off, fast cheap Claude model, local LLM via host.docker.internal', () => {
    const env = parseEnv(base);
    expect(env.LLM_PROVIDER).toBe('off');
    expect(env.ANTHROPIC_MODEL).toBe('claude-haiku-5-5');
    expect(env.LOCAL_LLM_BASE_URL).toBe('http://host.docker.internal:11434/v1');
  });

  it('treats blank optional keys as unset', () => {
    const env = parseEnv({ ...base, ANTHROPIC_API_KEY: '   ', OPENAI_MODEL: '' });
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.OPENAI_MODEL).toBeUndefined();
  });

  it('rejects an unknown provider', () => {
    expect(() => parseEnv({ ...base, LLM_PROVIDER: 'mystery' })).toThrow(/LLM_PROVIDER/);
  });
});
