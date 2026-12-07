import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';

import {
  AiError,
  providerErrorDetail,
  type ChatRequest,
  type Completion,
  type ConnectionCheck,
  type LLMProvider,
  type StructuredCompletion,
  type Usage,
} from './types';

/** Short, gentle replies: low effort keeps Haiku fast and cheap (plan §5.4). */
const EFFORT = 'low' as const;
/** Room for adaptive thinking plus a short reply; replies are kept short by the prompts. */
const MAX_TOKENS = 8000;

function usageOf(message: Anthropic.Message): Usage {
  return { inputTokens: message.usage.input_tokens, outputTokens: message.usage.output_tokens };
}

function textOf(message: Anthropic.Message): string {
  return message.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

/** SDK errors → gentle AiErrors (most specific first; never string-matched). */
function toAiError(error: unknown, model: string): unknown {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  )
    return new AiError('auth', 'Anthropic didn’t accept the API key in .env.');
  if (error instanceof Anthropic.NotFoundError)
    return new AiError('bad_model', `Anthropic doesn’t know the model “${model}”.`);
  if (error instanceof Anthropic.RateLimitError)
    return new AiError('busy', 'Anthropic is busy right now. Try again in a moment.');
  if (error instanceof Anthropic.APIConnectionError)
    return new AiError('unreachable', 'Couldn’t reach Anthropic. Check your internet connection.');
  if (error instanceof Anthropic.APIError) {
    const detail = providerErrorDetail(error.error);
    return new AiError(
      'failed',
      `Anthropic had a problem (${error.status ?? 'error'})${detail ? `: ${detail}` : '.'}`,
    );
  }
  return error;
}

/**
 * Anthropic adapter (plan §5.4): Claude via the official SDK. Default model
 * `claude-haiku-5-5` (fastest and cheapest Claude). Haiku has no server-side refusal
 * fallback, so a refusal comes back as `refused: true` and the panel shows a gentle note.
 */
export class AnthropicProvider implements LLMProvider {
  readonly id = 'anthropic' as const;
  readonly isLocal = false;
  readonly supportsJsonSchema = true;
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    private readonly modelId: string,
  ) {
    this.client = new Anthropic({ apiKey, timeout: 60_000 });
  }

  async model(): Promise<string> {
    return this.modelId;
  }

  async streamChat(request: ChatRequest, onText: (chunk: string) => void): Promise<Completion> {
    try {
      const stream = this.client.messages.stream(
        {
          model: this.modelId,
          max_tokens: MAX_TOKENS,
          system: request.system,
          messages: request.messages,
          output_config: { effort: EFFORT },
        },
        { signal: request.signal },
      );
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          onText(event.delta.text);
        }
      }
      const message = await stream.finalMessage();
      return {
        text: textOf(message),
        refused: message.stop_reason === 'refusal',
        usage: usageOf(message),
      };
    } catch (error) {
      throw toAiError(error, this.modelId);
    }
  }

  async generateStructured<T>(
    request: ChatRequest,
    schema: z.ZodType<T>,
  ): Promise<StructuredCompletion<T>> {
    try {
      const message = await this.client.messages.parse(
        {
          model: this.modelId,
          max_tokens: MAX_TOKENS,
          system: request.system,
          messages: request.messages,
          output_config: { effort: EFFORT, format: zodOutputFormat(schema) },
        },
        { signal: request.signal },
      );
      const refused = message.stop_reason === 'refusal';
      const parsed = refused ? null : schema.safeParse(message.parsed_output);
      return {
        text: textOf(message),
        refused,
        usage: usageOf(message),
        data: parsed?.success ? parsed.data : null,
      };
    } catch (error) {
      // A reply the SDK couldn't parse isn't an API failure: report "no data" so the
      // caller falls back to prompt-for-JSON with validation and one retry.
      if (!(error instanceof Anthropic.AnthropicError)) {
        return { text: '', refused: false, usage: null, data: null };
      }
      throw toAiError(error, this.modelId);
    }
  }

  /** Checks the key and model without spending tokens (Models API). */
  async testConnection(): Promise<ConnectionCheck> {
    try {
      const info = await this.client.models.retrieve(this.modelId);
      return {
        ok: true,
        message: `Connected to Anthropic · ${info.display_name ?? info.id}`,
        models: [info.id],
      };
    } catch (error) {
      const mapped = toAiError(error, this.modelId);
      if (mapped instanceof AiError) return { ok: false, message: mapped.message, models: [] };
      throw error;
    }
  }
}
