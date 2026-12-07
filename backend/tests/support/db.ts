import { sql } from 'drizzle-orm';

import { getDb } from '../../src/db';
import { settings, users, type User } from '../../src/db/schema';

/** Empties every table in the test database (DATABASE_URL points at journey_test in int tests). */
export async function resetDb(): Promise<void> {
  if (!process.env.DATABASE_URL?.includes('test')) {
    throw new Error('resetDb() refused: DATABASE_URL is not a test database');
  }
  await getDb().execute(sql`truncate table users restart identity cascade`);
}

export async function createTestUser(timezone = 'UTC'): Promise<User> {
  const [user] = await getDb().insert(users).values({ name: 'Tester', timezone }).returning();
  if (!user) throw new Error('Failed to create test user');
  await getDb().insert(settings).values({ userId: user.id });
  return user;
}
