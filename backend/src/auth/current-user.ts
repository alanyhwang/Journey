import { asc } from 'drizzle-orm';

import { getDb, schema } from '../db';
import type { User } from '../db/schema';

/**
 * The ONE place server code learns who the user is (plan §7.3).
 *
 * Single-user mode: returns the seeded journal owner.
 * Multi-user later: read the session (Auth.js / Better Auth) here instead —
 * every caller and every table is already scoped by user id, so nothing else changes.
 */
export async function getCurrentUser(): Promise<User> {
  const [user] = await getDb()
    .select()
    .from(schema.users)
    .orderBy(asc(schema.users.createdAt))
    .limit(1);

  if (!user) {
    throw new Error('No journal owner found. Run `pnpm db:seed` (Docker does this on start-up).');
  }
  return user;
}
