import { AnthropicProvider } from './anthropic';
import type { ProviderConfig } from './config';
import { OpenAiCompatibleProvider } from './openai-compatible';
import type { LLMProvider } from './types';

const DEFAULT_ANTHROPIC_MODEL = 'claude-haiku-5-5';
const MAX_CACHED_PROVIDERS = 20;

const providerCache = new Map<string, LLMProvider>();

function buildProvider(config: ProviderConfig, model: string | null): LLMProvider {
  if (config.id === 'anthropic') {
    return new AnthropicProvider(config.apiKey ?? '', model ?? DEFAULT_ANTHROPIC_MODEL);
  }
  return new OpenAiCompatibleProvider({
    id: config.id,
    label: config.label,
    baseUrl: config.baseUrl ?? '',
    apiKey: config.apiKey,
    model,
    isLocal: config.isLocal,
    supportsJsonSchema: config.id === 'openai',
  });
}

export function createProvider(config: ProviderConfig, modelOverride: string | null): LLMProvider {
  const model = modelOverride ?? config.model;
  const cacheKey = [config.id, config.baseUrl, config.apiKey, model].join('|');
  const cached = providerCache.get(cacheKey);
  if (cached) return cached;

  const provider = buildProvider(config, model);
  if (providerCache.size > MAX_CACHED_PROVIDERS) providerCache.clear();
  providerCache.set(cacheKey, provider);
  return provider;
}
