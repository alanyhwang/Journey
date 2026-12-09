import { describe, expect, it, vi } from 'vitest';

import { parseEnv } from '../../../src/env';
import { providerConfigs } from '../../../src/ai/config';
import { connectionProblem, secureLocalFetch } from '../../../src/ai/secure-local';

const base = 'https://local.llm.home:8444/v1';

describe('Secure Local AI', () => {
  it.each([base, base + '/'])('uses the local model listing for %s', (url) => {
    const env = parseEnv({ DATABASE_URL: 'test', LOCAL_LLM_BASE_URL: url });
    expect(providerConfigs(env).local.isLocal).toBe(true);
  });

  it('requires a key for the secure server and rejects plaintext configuration', () => {
    const env = parseEnv({ DATABASE_URL: 'test', LOCAL_LLM_BASE_URL: base });
    expect(providerConfigs(env).local.configured).toBe(false);
    env.LOCAL_LLM_API_KEY = 'test-only';
    expect(providerConfigs(env).local.configured).toBe(true);
    env.LOCAL_LLM_BASE_URL = base.replace('https:', 'http:');
    expect(providerConfigs(env).local.configured).toBe(false);
  });

  it('does not exempt unrelated home domains from consent', () => {
    const env = parseEnv({
      DATABASE_URL: 'test',
      LOCAL_LLM_BASE_URL: 'https://elsewhere.home:8444/v1',
    });
    expect(providerConfigs(env).local.isLocal).toBe(false);
  });

  it.each(['http://local.llm.home/v1', 'https://local.llm.home:8443/v1'])(
    'rejects an unexpected port for the secure hostname (%s)',
    (url) => {
      const env = parseEnv({
        DATABASE_URL: 'test',
        LOCAL_LLM_BASE_URL: url,
        LOCAL_LLM_API_KEY: 'test-only',
      });
      expect(providerConfigs(env).local.configured).toBe(false);
    },
  );

  it.each([
    'http://local.llm.home:8444/v1/models',
    'https://local.llm.home:8443/v1/models',
    'https://local.llm.home.example:8444/v1/models',
    'https://192.168.1.88:8444/v1/models',
    base + '/v1/models',
    base + '/models?unexpected=1',
    base + '/chat/completions',
  ])('blocks unexpected GET targets before connecting (%s)', async (url) => {
    await expect(secureLocalFetch(url)).rejects.toMatchObject({ code: 'LOCAL_TARGET' });
  });

  it('fails closed on a missing CA file', async () => {
    vi.stubEnv('LOCAL_LLM_CA_FILE', 'missing-test-certificate/ca.crt');
    try {
      await expect(secureLocalFetch(base + '/models')).rejects.toMatchObject({ code: 'LOCAL_CA' });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('unwraps fetch causes without printing raw error text or unknown codes', () => {
    const cause = Object.assign(new Error('sensitive text'), { code: 'ENOTFOUND' });
    const error = new Error('SDK', { cause: new TypeError('fetch failed', { cause }) });
    expect(connectionProblem(error)).toBe('ENOTFOUND — Hostname lookup failed.');
    cause.code = 'sensitive text';
    expect(connectionProblem(error)).toBe('Connection failed.');
  });
});
