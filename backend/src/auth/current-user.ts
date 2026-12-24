import { asc } from 'drizzle-orm';

import { getDb, schema } from '../db';
import type { User } from '../db/schema';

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
