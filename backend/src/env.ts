import { z } from 'zod';

/**
 * Server-side environment, validated once on first use.
 * Read lazily (not at import time) so `next build` and unit tests don't need a full .env.
 * API keys live ONLY here (from .env) — never in the database or the browser (plan §5.4).
 */
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required (see .env.example)'),

  LLM_PROVIDER: z.enum(['local', 'anthropic', 'openai', 'off']).default('off'),
  LOCAL_LLM_BASE_URL: z.string().default('http://host.docker.internal:11434/v1'),
  LOCAL_LLM_API_KEY: optional,
  LOCAL_LLM_MODEL: optional,
  ANTHROPIC_API_KEY: optional,
  ANTHROPIC_MODEL: z.string().default('claude-haiku-5-5'),
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: optional,
  /** Optional: an OpenAI-compatible cloud endpoint other than api.openai.com. */
  OPENAI_BASE_URL: optional,

  /** Optional JSON array of { name, contact, url? } replacing the built-in crisis lines. */
  CRISIS_RESOURCES: optional,
});

export type Env = z.infer<typeof envSchema>;

/** Validates an environment object. Throws a readable error listing every problem. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment:\n${issues.join('\n')}`);
  }
  return parsed.data;
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
