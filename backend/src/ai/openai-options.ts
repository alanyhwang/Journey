import type { ProviderId } from './provider-id';
import { isReservedForSecureLocal } from './secure-local';

export interface OpenAiCompatibleOptions {
  id: Extract<ProviderId, 'local' | 'openai'>;
  label: string;
  baseUrl: string;
  apiKey: string | null;
  model: string | null;
  isLocal: boolean;
  supportsJsonSchema: boolean;
}

export function usesSecureLocalGateway(
  options: Pick<OpenAiCompatibleOptions, 'id' | 'baseUrl'>,
): boolean {
  return options.id === 'local' && isReservedForSecureLocal(options.baseUrl);
}
