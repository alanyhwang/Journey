import type { z } from 'zod';

/**
 * The provider-agnostic AI layer (plan §5.4). Every provider is an HTTP API — local
 * servers included; Journey never runs a model itself.
 */
export type ProviderId = 'local' | 'anthropic' | 'openai';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  system: string;
  messages: ChatMessage[];
  /** Cancels the request (e.g. the panel was closed). */
  signal?: AbortSignal;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface Completion {
  text: string;
  /** The model declined to answer (Anthropic `stop_reason: "refusal"`, OpenAI refusal). */
  refused: boolean;
  usage: Usage | null;
}

export interface StructuredCompletion<T> extends Completion {
  /** null when the reply didn't match the schema. */
  data: T | null;
}

export interface ConnectionCheck {
  ok: boolean;
  message: string;
  /** Models the server offers (local servers list them; cloud shows the configured one). */
  models: string[];
}

export interface LLMProvider {
  readonly id: ProviderId;
  /** Model actually used (for local servers resolved from /v1/models when not configured). */
  model(): Promise<string>;
  /** Base URL is localhost / Docker host / private network: the text never leaves home. */
  readonly isLocal: boolean;
  /** Native JSON-schema output; otherwise prompt-for-JSON + validation + one retry. */
  readonly supportsJsonSchema: boolean;
  /** Streams text to `onText` and resolves with the whole reply. */
  streamChat(request: ChatRequest, onText: (chunk: string) => void): Promise<Completion>;
  /** Native structured output (only called when `supportsJsonSchema`). */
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

/** An AI problem with a gentle, user-facing message. Never contains journal text. */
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

/**
 * The provider's own explanation from an API error body (`{ error: { message } }`, the
 * shape both Anthropic and OpenAI use), e.g. "Your credit balance is too low…". It describes
 * the request or account, never the journal text, so it's safe to show and log.
 */
export function providerErrorDetail(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const outer = body as { error?: unknown; message?: unknown };
  const inner =
    outer.error && typeof outer.error === 'object' ? (outer.error as { message?: unknown }) : null;
  const message = inner?.message ?? outer.message;
  return typeof message === 'string' && message.trim() ? message.trim().slice(0, 300) : null;
}
