import { getCurrentUser, reflectOnMoment, type ReflectEvent } from '@journey/backend';

import { isCrossSite } from '@/lib/same-origin';

/**
 * Step 4 of reframing (plan §5.2): streams Journey's reflection as newline-delimited JSON
 * events (`start`, `text`…, `done` — or `crisis` / `error`). A route handler rather than a
 * server action because it streams.
 *
 * There's no login (the app listens on localhost only), so guard against other websites
 * POSTing here from the user's browser: same-origin requests with a JSON body only.
 */
export async function POST(request: Request): Promise<Response> {
  if (isCrossSite(request)) return new Response('Forbidden', { status: 403 });
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return new Response('Expected JSON', { status: 415 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }
  const user = await getCurrentUser();
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      // The panel may close mid-stream (request aborted): stop writing quietly then.
      let open = true;
      const emit = (event: ReflectEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };
      try {
        await reflectOnMoment(user, input, emit, request.signal);
      } finally {
        if (open) controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
