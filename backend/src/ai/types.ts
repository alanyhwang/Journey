import type { z } from 'zod';

import type { ProviderId } from './provider-id';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  system: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface Completion {
  text: string;
  refused: boolean;
  usage: Usage | null;
}

export interface StructuredCompletion<T> extends Completion {
  data: T | null;
}

export interface ConnectionCheck {
  ok: boolean;
  message: string;
  models: string[];
}

export interface LLMProvider {
  readonly id: ProviderId;
  model(): Promise<string>;
  readonly isLocal: boolean;
  readonly supportsJsonSchema: boolean;
  streamChat(request: ChatRequest, onText: (chunk: string) => void): Promise<Completion>;
  generateStructured<T>(
    request: ChatRequest,
    schema: z.ZodType<T>,
    name: string,
  ): Promise<StructuredCompletion<T>>;
  testConnection(): Promise<ConnectionCheck>;
}

export type AiErrorCode =
  | 'off'
  | 'not_configured'
  | 'needs_consent'
  | 'cap_reached'
  | 'unreachable'
  | 'auth'
  | 'bad_model'
  | 'busy'
  | 'failed';

export class AiError extends Error {
  constructor(
    public readonly code: AiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AiError';
  }
}

export function isAiError(error: unknown): error is AiError {
  return error instanceof AiError;
}

const MAX_ERROR_DETAIL_LENGTH = 300;

export function providerErrorDetail(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const outer = body as { error?: unknown; message?: unknown };
  const inner =
    outer.error && typeof outer.error === 'object' ? (outer.error as { message?: unknown }) : null;
  const message = inner?.message ?? outer.message;
  if (typeof message !== 'string' || !message.trim()) return null;
  return message.trim().slice(0, MAX_ERROR_DETAIL_LENGTH);
}
