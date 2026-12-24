import type { Env } from '../env';
import { isLocalUrl } from './local-url';
import { isSecureLocal, isReservedForSecureLocal } from './secure-local';
import type { ProviderId } from './provider-id';

export interface ProviderConfig {
  id: ProviderId;
  label: string;
  configured: boolean;
  missing: string | null;
  baseUrl: string | null;
  apiKey: string | null;
  model: string | null;
  isLocal: boolean;
}

function missingLocalSetting(env: Env): string | null {
  const url = env.LOCAL_LLM_BASE_URL;
  if (!url) return 'Set LOCAL_LLM_BASE_URL in .env';
  if (!isReservedForSecureLocal(url)) return null;
  if (!isSecureLocal(url)) return 'Use https://local.llm.home:8444/v1 for Secure Local AI.';
  return env.LOCAL_LLM_API_KEY ? null : 'Set LOCAL_LLM_API_KEY in .env';
}

function missingOpenAiSetting(env: Env): string | null {
  if (!env.OPENAI_API_KEY) return 'Add OPENAI_API_KEY to .env';
  return env.OPENAI_MODEL ? null : 'Set OPENAI_MODEL in .env (a small, fast model)';
}

export function providerConfigs(env: Env): Record<ProviderId, ProviderConfig> {
  const localUrl = env.LOCAL_LLM_BASE_URL;
  const localMissing = missingLocalSetting(env);
  const openaiMissing = missingOpenAiSetting(env);
  const openaiUrl = env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';
  return {
    local: {
      id: 'local',
      label: 'Local model',
      configured: localMissing === null,
      missing: localMissing,
      baseUrl: localUrl,
      apiKey: env.LOCAL_LLM_API_KEY ?? null,
      model: env.LOCAL_LLM_MODEL ?? null,
      isLocal: isSecureLocal(localUrl) || isLocalUrl(localUrl),
    },
    anthropic: {
      id: 'anthropic',
      label: 'Anthropic',
      configured: Boolean(env.ANTHROPIC_API_KEY),
      missing: env.ANTHROPIC_API_KEY ? null : 'Add ANTHROPIC_API_KEY to .env',
      baseUrl: null,
      apiKey: env.ANTHROPIC_API_KEY ?? null,
      model: env.ANTHROPIC_MODEL,
      isLocal: false,
    },
    openai: {
      id: 'openai',
      label: 'OpenAI',
      configured: openaiMissing === null,
      missing: openaiMissing,
      baseUrl: openaiUrl,
      apiKey: env.OPENAI_API_KEY ?? null,
      model: env.OPENAI_MODEL ?? null,
      isLocal: isLocalUrl(openaiUrl),
    },
  };
}
