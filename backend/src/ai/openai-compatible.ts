import OpenAI from 'openai';
import { z } from 'zod';

import { toOpenAiCompatibleError } from './openai-errors';
import { usesSecureLocalGateway, type OpenAiCompatibleOptions } from './openai-options';
import { secureLocalFetch } from './secure-local';
import {
  AiError,
  type ChatRequest,
  type Completion,
  type ConnectionCheck,
  type LLMProvider,
  type StructuredCompletion,
  type Usage,
} from './types';

const MODEL_LIST_TTL_MS = 60_000;
const PLACEHOLDER_API_KEY = 'not-needed';
const SLOW_LOCAL_CLIENT_LIMITS = { timeout: 180_000, maxRetries: 0 };
const CLOUD_CLIENT_LIMITS = { timeout: 60_000, maxRetries: 2 };
const SECURE_GATEWAY_CLIENT_OPTIONS = { fetch: secureLocalFetch, logLevel: 'off' as const };

function toUsage(usage: OpenAI.CompletionUsage | null | undefined): Usage | null {
  if (!usage) return null;
  return { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens };
}

function parseMatching<T>(schema: z.ZodType<T>, json: string): T | null {
  try {
    return schema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

export class OpenAiCompatibleProvider implements LLMProvider {
  readonly id: OpenAiCompatibleOptions['id'];
  readonly isLocal: boolean;
  readonly supportsJsonSchema: boolean;
  private readonly client: OpenAI;
  private listed: { at: number; models: string[] } | null = null;

  constructor(private readonly options: OpenAiCompatibleOptions) {
    this.id = options.id;
    this.isLocal = options.isLocal;
    this.supportsJsonSchema = options.supportsJsonSchema;
    this.client = new OpenAI({
      ...(usesSecureLocalGateway(options) && SECURE_GATEWAY_CLIENT_OPTIONS),
      baseURL: options.baseUrl,
      apiKey: options.apiKey ?? PLACEHOLDER_API_KEY,
      ...(options.isLocal ? SLOW_LOCAL_CLIENT_LIMITS : CLOUD_CLIENT_LIMITS),
    });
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
      throw toOpenAiCompatibleError(error, this.options);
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
        usage = toUsage(chunk.usage) ?? usage;
      }
      return { text, refused, usage };
    } catch (error) {
      throw toOpenAiCompatibleError(error, this.options);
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
      const usage = toUsage(response.usage);
      if (message?.refusal) return { text, refused: true, usage, data: null };
      return { text, refused: false, usage, data: parseMatching(schema, text) };
    } catch (error) {
      throw toOpenAiCompatibleError(error, this.options);
    }
  }

  async testConnection(): Promise<ConnectionCheck> {
    try {
      return await (this.isLocal ? this.testLocalServer() : this.testCloudModel());
    } catch (error) {
      const mapped = toOpenAiCompatibleError(error, this.options);
      if (mapped instanceof AiError) return { ok: false, message: mapped.message, models: [] };
      throw error;
    }
  }

  private async testLocalServer(): Promise<ConnectionCheck> {
    const models = await this.listModels();
    const configured = this.options.model;
    if (models.length === 0) {
      return {
        ok: false,
        message: 'Connected, but the server isn’t serving any model yet.',
        models,
      };
    }
    if (configured && !models.includes(configured)) {
      return {
        ok: false,
        message: `Connected, but “${configured}” isn’t one of its models.`,
        models,
      };
    }
    return {
      ok: true,
      message: `Connected to your local AI server · ${configured ?? models[0]}`,
      models,
    };
  }

  private async testCloudModel(): Promise<ConnectionCheck> {
    const model = await this.model();
    await this.client.models.retrieve(model);
    return {
      ok: true,
      message: `Connected to ${this.options.label} · ${model}`,
      models: [model],
    };
  }
}
