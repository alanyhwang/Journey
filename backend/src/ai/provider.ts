import { AnthropicProvider } from './anthropic';
import type { ProviderConfig } from './config';
import { OpenAiCompatibleProvider } from './openai-compatible';
import type { LLMProvider } from './types';

/** Providers are reused between requests (local servers' model lists are cached on them). */
const cache = new Map<string, LLMProvider>();

/** The adapter for a configured provider (plan §5.4), with an optional model override. */
export function createProvider(config: ProviderConfig, model: string | null): LLMProvider {
  const key = [config.id, config.baseUrl, config.apiKey, model ?? config.model].join('|');
  const cached = cache.get(key);
  if (cached) return cached;

  let provider: LLMProvider;
  if (config.id === 'anthropic') {
    provider = new AnthropicProvider(
      config.apiKey ?? '',
      model ?? config.model ?? 'claude-haiku-5-5',
    );
  } else {
    provider = new OpenAiCompatibleProvider({
      id: config.id,
      label: config.label,
      baseUrl: config.baseUrl ?? '',
      apiKey: config.apiKey,
      model: model ?? config.model,
      isLocal: config.isLocal,
      // OpenAI has JSON-schema output; local servers vary, so they get prompt-for-JSON.
      supportsJsonSchema: config.id === 'openai',
    });
  }
  if (cache.size > 20) cache.clear();
  cache.set(key, provider);
  return provider;
}
