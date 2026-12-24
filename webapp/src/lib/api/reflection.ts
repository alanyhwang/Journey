import type { ReflectEvent } from '@journey/backend/shared';

import type { Moment } from '@/lib/reframe-moment';

import { readJsonLines } from './json-lines';

export async function* streamReflection(
  request: Moment & { acknowledgedSafety: boolean },
  signal: AbortSignal,
): AsyncGenerator<ReflectEvent> {
  const response = await fetch('/api/ai/reflect', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok) throw new Error(`Reflection request failed: ${response.status}`);
  if (response.body) yield* readJsonLines<ReflectEvent>(response.body);
}
