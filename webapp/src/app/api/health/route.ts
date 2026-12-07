import { checkDatabase } from '@journey/backend';

/** Liveness + DB check, used by the Docker healthcheck. */
export async function GET() {
  const dbUp = await checkDatabase();
  return dbUp
    ? Response.json({ status: 'ok', db: 'up' })
    : Response.json({ status: 'error', db: 'down' }, { status: 503 });
}
