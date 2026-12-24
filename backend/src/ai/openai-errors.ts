import OpenAI from 'openai';

import { usesSecureLocalGateway, type OpenAiCompatibleOptions } from './openai-options';
import { connectionProblem } from './secure-local';
import { AiError, providerErrorDetail } from './types';

function toSecureGatewayError(error: unknown): AiError | null {
  if (error instanceof OpenAI.APIConnectionError) {
    return new AiError('unreachable', connectionProblem(error));
  }
  const isKeyRejection =
    error instanceof OpenAI.APIError && (error.status === 401 || error.status === 403);
  if (error instanceof OpenAI.APIError && !isKeyRejection) {
    return new AiError('failed', `Local AI request failed (HTTP ${error.status ?? 'unknown'}).`);
  }
  return null;
}

export function toOpenAiCompatibleError(error: unknown, options: OpenAiCompatibleOptions): unknown {
  if (usesSecureLocalGateway(options)) {
    const gatewayError = toSecureGatewayError(error);
    if (gatewayError) return gatewayError;
  }

  const serverName = options.isLocal ? 'your local AI server' : options.label;
  if (
    error instanceof OpenAI.AuthenticationError ||
    error instanceof OpenAI.PermissionDeniedError
  ) {
    return new AiError('auth', `${serverName} didn’t accept the API key in .env.`);
  }
  if (error instanceof OpenAI.NotFoundError) {
    return new AiError(
      'bad_model',
      `${serverName} doesn’t have the model “${options.model ?? '?'}”.`,
    );
  }
  if (error instanceof OpenAI.RateLimitError) {
    return new AiError('busy', `${serverName} is busy right now. Try again in a moment.`);
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return new AiError(
      'unreachable',
      options.isLocal
        ? `Couldn’t reach your local AI server at ${options.baseUrl}. Is it running?`
        : `Couldn’t reach ${options.label}. Check your internet connection.`,
    );
  }
  if (error instanceof OpenAI.APIError) {
    const detail = providerErrorDetail(error.error);
    return new AiError(
      'failed',
      `${serverName} had a problem (${error.status ?? 'error'})${detail ? `: ${detail}` : '.'}`,
    );
  }
  return error;
}
