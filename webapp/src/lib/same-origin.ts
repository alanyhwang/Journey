/**
 * There's no login (the app listens on localhost only), so route handlers that read or
 * change the journal guard against other websites using them from the user's browser.
 * Compares the Origin with the Host the browser addressed (behind Docker, request.url can
 * carry the server's internal bind address instead), and refuses cross-site fetches.
 */
export function isCrossSite(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin) return false;
  try {
    return !host || new URL(origin).host !== host;
  } catch {
    return true;
  }
}
