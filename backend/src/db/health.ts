import { sql } from 'drizzle-orm';

import { getDb } from './index';

/** True when the database answers a trivial query. Used by /api/health and the Docker healthcheck. */
export async function checkDatabase(): Promise<boolean> {
  try {
    await getDb().execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}
