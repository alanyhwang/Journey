import { exportJournal, getCurrentUser, todayIn } from '@journey/backend';

import { isCrossSite } from '@/lib/same-origin';

/** Downloads the whole journal as one JSON file (plan §3.13): the in-app backup. */
export async function GET(request: Request): Promise<Response> {
  if (isCrossSite(request)) return new Response('Forbidden', { status: 403 });
  const user = await getCurrentUser();
  const data = await exportJournal(user);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="journey-${todayIn(user.timezone)}.json"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
