import { getCurrentUser, importJournal, isJournalError } from '@journey/backend';

import { isCrossSite } from '@/lib/same-origin';

/** Exports are a few MB at most; refuse anything far bigger. */
const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Imports a Journey JSON export (plan §3.13), merging it into the journal: entries already
 * there are kept as they are. A route handler rather than a server action because exports
 * can be bigger than a server action's request limit. Same-origin JSON only.
 */
export async function POST(request: Request): Promise<Response> {
  if (isCrossSite(request)) return new Response('Forbidden', { status: 403 });
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return Response.json({ ok: false, error: 'Expected a JSON file.' }, { status: 415 });
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) {
    return Response.json({ ok: false, error: 'That file is too big to import.' }, { status: 413 });
  }

  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) throw new RangeError('too big');
    raw = JSON.parse(text);
  } catch (error) {
    const message =
      error instanceof RangeError
        ? 'That file is too big to import.'
        : 'That file isn’t valid JSON.';
    return Response.json({ ok: false, error: message }, { status: 400 });
  }

  try {
    const summary = await importJournal(await getCurrentUser(), raw);
    return Response.json({ ok: true, summary });
  } catch (error) {
    if (isJournalError(error)) {
      return Response.json({ ok: false, error: error.message }, { status: 422 });
    }
    console.error('Import failed:', (error as Error).name); // never log journal text
    return Response.json(
      { ok: false, error: 'Something went wrong importing that file.' },
      { status: 500 },
    );
  }
}
