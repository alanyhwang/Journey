import OpenAI from 'openai';
import { z } from 'zod';

import { connectionProblem, reservedLocalAddress, secureLocalFetch } from './secure-local';

import {
  AiError,
  providerErrorDetail,
  type ChatRequest,
  type Completion,
  type ConnectionCheck,
  type LLMProvider,
  type ProviderId,
  type StructuredCompletion,
  type Usage,
} from './types';

/** How long a local server's model list is trusted before asking again. */
const MODEL_LIST_TTL_MS = 60_000;

export interface OpenAiCompatibleOptions {
  id: Extract<ProviderId, 'local' | 'openai'>;
  label: string;
  baseUrl: string;
  apiKey: string | null;
  /** null for local servers = use the first model the server lists. */
  model: string | null;
  isLocal: boolean;
  /** Native JSON-schema output (OpenAI yes; local servers vary, so prompt-for-JSON). */
  supportsJsonSchema: boolean;
}

/**
 * One code path for every OpenAI-compatible API (plan §5.4): local servers (Ollama,
 * LM Studio, llama.cpp, vLLM…) and OpenAI itself differ only in base URL, key and
 * capability flags.
 */
export class OpenAiCompatibleProvider implements LLMProvider {
  readonly id: Extract<ProviderId, 'local' | 'openai'>;
  readonly isLocal: boolean;
  readonly supportsJsonSchema: boolean;
  private readonly client: OpenAI;
  private listed: { at: number; models: string[] } | null = null;

  constructor(private readonly options: OpenAiCompatibleOptions) {
    this.id = options.id;
    this.isLocal = options.isLocal;
    this.supportsJsonSchema = options.supportsJsonSchema;
    this.client = new OpenAI({
      ...(options.id === 'local' && reservedLocalAddress(options.baseUrl)
        ? { fetch: secureLocalFetch, logLevel: 'off' as const }
        : {}),
      baseURL: options.baseUrl,
      // Local servers usually ignore the key, but the SDK wants one.
      apiKey: options.apiKey ?? 'not-needed',
      // Small local models can be slow to answer; don't hammer them with retries.
      timeout: options.isLocal ? 180_000 : 60_000,
      maxRetries: options.isLocal ? 0 : 2,
    });
  }

  private where(): string {
    return this.isLocal ? 'your local AI server' : this.options.label;
  }

  /** SDK errors → gentle AiErrors (most specific first). */
  private toAiError(error: unknown): unknown {
    if (this.id === 'local' && reservedLocalAddress(this.options.baseUrl)) {
      if (error instanceof OpenAI.APIConnectionError) {
        return new AiError('unreachable', connectionProblem(error));
      }
      if (error instanceof OpenAI.APIError && error.status !== 401 && error.status !== 403) {
        return new AiError(
          'failed',
          'Local AI request failed (HTTP ' + (error.status ?? 'unknown') + ').',
        );
      }
    }
    if (
      error instanceof OpenAI.AuthenticationError ||
      error instanceof OpenAI.PermissionDeniedError
    )
      return new AiError('auth', `${this.where()} didn’t accept the API key in .env.`);
    if (error instanceof OpenAI.NotFoundError)
      return new AiError(
        'bad_model',
        `${this.where()} doesn’t have the model “${this.options.model ?? '?'}”.`,
      );
    if (error instanceof OpenAI.RateLimitError)
      return new AiError('busy', `${this.where()} is busy right now. Try again in a moment.`);
    if (error instanceof OpenAI.APIConnectionError)
      return new AiError(
        'unreachable',
        this.isLocal
          ? `Couldn’t reach your local AI server at ${this.options.baseUrl}. Is it running?`
          : `Couldn’t reach ${this.options.label}. Check your internet connection.`,
      );
    if (error instanceof OpenAI.APIError) {
      const detail = providerErrorDetail(error.error);
      return new AiError(
        'failed',
        `${this.where()} had a problem (${error.status ?? 'error'})${detail ? `: ${detail}` : '.'}`,
      );
    }
    return error;
  }

  private async listModels(): Promise<string[]> {
    if (this.listed && Date.now() - this.listed.at < MODEL_LIST_TTL_MS) return this.listed.models;
    const models: string[] = [];
    for await (const model of this.client.models.list()) models.push(model.id);
    this.listed = { at: Date.now(), models };
    return models;
  }

  async model(): Promise<string> {
    if (this.options.model) return this.options.model;
    try {
      const [first] = await this.listModels();
      if (first) return first;
    } catch (error) {
      throw this.toAiError(error);
    }
    throw new AiError(
      'bad_model',
      'Your local AI server isn’t serving any model yet. Load one, or set LOCAL_LLM_MODEL in .env.',
    );
  }

  private messages(request: ChatRequest): OpenAI.ChatCompletionMessageParam[] {
    return [{ role: 'system', content: request.system }, ...request.messages];
  }

  async streamChat(request: ChatRequest, onText: (chunk: string) => void): Promise<Completion> {
    const model = await this.model();
    try {
      const stream = await this.client.chat.completions.create(
        {
          model,
          messages: this.messages(request),
          stream: true,
          // Usage only matters for cloud cost tracking; some local servers reject the option.
          ...(this.isLocal ? {} : { stream_options: { include_usage: true } }),
        },
        { signal: request.signal },
      );
      let text = '';
      let refused = false;
      let usage: Usage | null = null;
      for await (const chunk of stream) {
        const choice = chunk.choices[0];
        const delta = choice?.delta?.content;
        if (delta) {
          text += delta;
          onText(delta);
        }
        if (choice?.delta?.refusal) refused = true;
        if (choice?.finish_reason === 'content_filter') refused = true;
        if (chunk.usage) {
          usage = {
            inputTokens: chunk.usage.prompt_tokens,
            outputTokens: chunk.usage.completion_tokens,
          };
        }
      }
      return { text, refused, usage };
    } catch (error) {
      throw this.toAiError(error);
    }
  }

  async generateStructured<T>(
    request: ChatRequest,
    schema: z.ZodType<T>,
    name: string,
  ): Promise<StructuredCompletion<T>> {
    const model = await this.model();
    try {
      const response = await this.client.chat.completions.create(
        {
          model,
          messages: this.messages(request),
          response_format: {
            type: 'json_schema',
            json_schema: {
              name,
              strict: true,
              schema: z.toJSONSchema(schema) as Record<string, unknown>,
            },
          },
        },
        { signal: request.signal },
      );
      const message = response.choices[0]?.message;
      const text = message?.content ?? '';
      const usage = response.usage
        ? {
            inputTokens: response.usage.prompt_tokens,
            outputTokens: response.usage.completion_tokens,
          }
        : null;
      if (message?.refusal) return { text, refused: true, usage, data: null };
      let data: T | null = null;
      try {
        const parsed = schema.safeParse(JSON.parse(text));
        data = parsed.success ? parsed.data : null;
      } catch {
        data = null;
      }
      return { text, refused: false, usage, data };
    } catch (error) {
      throw this.toAiError(error);
    }
  }

  async testConnection(): Promise<ConnectionCheck> {
    try {
      if (this.isLocal) {
        const models = await this.listModels();
        const configured = this.options.model;
        if (models.length === 0)
          return {
            ok: false,
            message: 'Connected, but the server isn’t serving any model yet.',
            models,
          };
        if (configured && !models.includes(configured))
          return {
            ok: false,
            message: `Connected, but “${configured}” isn’t one of its models.`,
            models,
          };
        return {
          ok: true,
          message: `Connected to your local AI server · ${configured ?? models[0]}`,
          models,
        };
      }
      const model = await this.model();
      await this.client.models.retrieve(model);
      return {
        ok: true,
        message: `Connected to ${this.options.label} · ${model}`,
        models: [model],
      };
    } catch (error) {
      const mapped = this.toAiError(error);
      if (mapped instanceof AiError) return { ok: false, message: mapped.message, models: [] };
      throw error;
    }
  }
}
