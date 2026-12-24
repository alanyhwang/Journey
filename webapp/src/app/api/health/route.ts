import { checkDatabase } from '@journey/backend';

export async function GET() {
  const dbUp = await checkDatabase();
  return dbUp
    ? Response.json({ status: 'ok', db: 'up' })
    : Response.json({ status: 'error', db: 'down' }, { status: 503 });
}
