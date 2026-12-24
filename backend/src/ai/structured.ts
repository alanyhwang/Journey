import type { z } from 'zod';

import { JSON_RETRY_MESSAGE } from './prompts';
import type { ChatRequest, LLMProvider, StructuredCompletion, Usage } from './types';

const MAX_PROMPTED_ATTEMPTS = 2;

export function extractJson(text: string): unknown {
  const unfenced = text.replace(/```(?:json)?/gi, '');
  const start = unfenced.indexOf('{');
  const end = unfenced.lastIndexOf('}');
  if (start === -1 || end <= start) return undefined;
  try {
    return JSON.parse(unfenced.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

function addUsage(a: Usage | null, b: Usage | null): Usage | null {
  if (!a) return b;
  if (!b) return a;
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
  };
}

export async function generateJson<T>(
  provider: LLMProvider,
  request: ChatRequest,
  options: {
    schema: z.ZodType<T>;
    lenient: z.ZodType<T>;
    name: string;
    jsonInstruction: string;
  },
): Promise<StructuredCompletion<T>> {
  let usage: Usage | null = null;

  if (provider.supportsJsonSchema) {
    const native = await provider.generateStructured(request, options.schema, options.name);
    usage = addUsage(usage, native.usage);
    if (native.data !== null || native.refused) return { ...native, usage };
  }

  const last = request.messages.at(-1);
  const messages = [
    ...request.messages.slice(0, -1),
    { role: 'user' as const, content: `${last?.content ?? ''}\n\n${options.jsonInstruction}` },
  ];
  let text = '';
  for (let attempt = 1; attempt <= MAX_PROMPTED_ATTEMPTS; attempt++) {
    const reply = await provider.streamChat({ ...request, messages }, () => {});
    usage = addUsage(usage, reply.usage);
    text = reply.text;
    if (reply.refused) return { text, refused: true, usage, data: null };
    const parsed = options.lenient.safeParse(extractJson(text));
    if (parsed.success) return { text, refused: false, usage, data: parsed.data };
    messages.push(
      { role: 'assistant', content: text },
      { role: 'user', content: JSON_RETRY_MESSAGE },
    );
  }
  return { text, refused: false, usage, data: null };
}
