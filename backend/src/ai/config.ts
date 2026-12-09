import type { Env } from '../env';
import { isLocalUrl } from './local-url';
import { isSecureLocal, reservedLocalAddress } from './secure-local';
import type { ProviderId } from './types';

/** What .env says about one provider. API keys stay server-side, in memory only. */
export interface ProviderConfig {
  id: ProviderId;
  label: string;
  /** Has everything it needs in .env (it may still be unreachable). */
  configured: boolean;
  /** Why it isn't configured, for the settings page. */
  missing: string | null;
  baseUrl: string | null;
  apiKey: string | null;
  /** Default model from .env (local: blank = whatever the server serves first). */
  model: string | null;
  isLocal: boolean;
}

export const PROVIDER_IDS: readonly ProviderId[] = ['local', 'anthropic', 'openai'];

export function providerConfigs(env: Env): Record<ProviderId, ProviderConfig> {
  const localUrl = env.LOCAL_LLM_BASE_URL;
  let localMissing: string | null = localUrl ? null : 'Set LOCAL_LLM_BASE_URL in .env';
  if (reservedLocalAddress(localUrl)) {
    if (!isSecureLocal(localUrl))
      localMissing = 'Use https://local.llm.home:8444/v1 for Secure Local AI.';
    else if (!env.LOCAL_LLM_API_KEY) localMissing = 'Set LOCAL_LLM_API_KEY in .env';
  }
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
      configured: Boolean(env.OPENAI_API_KEY && env.OPENAI_MODEL),
      missing: !env.OPENAI_API_KEY
        ? 'Add OPENAI_API_KEY to .env'
        : !env.OPENAI_MODEL
          ? 'Set OPENAI_MODEL in .env (a small, fast model)'
          : null,
      baseUrl: openaiUrl,
      apiKey: env.OPENAI_API_KEY ?? null,
      model: env.OPENAI_MODEL ?? null,
      isLocal: isLocalUrl(openaiUrl),
    },
  };
}
