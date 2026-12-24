import { z } from 'zod';

export const PROVIDER_IDS = ['local', 'anthropic', 'openai'] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export const providerIdSchema = z.enum(PROVIDER_IDS);

export function toProviderId(value: string | null): ProviderId | null {
  return providerIdSchema.safeParse(value).data ?? null;
}
