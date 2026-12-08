import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

import { settings, users } from './schema';

/**
 * Database start-up steps shared by the dev scripts (`pnpm db:migrate`, `pnpm db:seed`) and
 * the production image's start-up (prod-start.ts): apply migrations, then make sure the
 * single journal owner exists.
 */

export async function applyMigrations(url: string, migrationsFolder: string): Promise<void> {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(sql), { migrationsFolder });
  } finally {
    await sql.end();
  }
}

function resolveTimezone(): string {
  const fromEnv = process.env.SEED_TIMEZONE?.trim();
  if (fromEnv) return fromEnv;
  // Inside Docker this is usually UTC; the app follows the browser's timezone anyway.
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** Creates the journal owner + settings if missing. Returns a line saying what happened. */
export async function seedOwner(url: string): Promise<string> {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  const db = drizzle(sql);
  try {
    const [existing] = await db.select({ name: users.name }).from(users).limit(1);
    if (existing) return `Seed skipped — journal owner "${existing.name}" already exists`;
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          name: process.env.SEED_USER_NAME?.trim() || 'Friend',
          timezone: resolveTimezone(),
          hemisphere: 'northern',
        })
        .returning();
      if (!user) throw new Error('Failed to insert user');
      await tx.insert(settings).values({ userId: user.id });
      return `Seeded journal owner "${user.name}" (${user.timezone})`;
    });
  } finally {
    await sql.end();
  }
}
