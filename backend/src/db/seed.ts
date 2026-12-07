/**
 * Idempotent seed: creates the single journal owner + their settings if missing.
 * Run with `pnpm db:seed` (the dev container runs it automatically on start-up).
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { loadRootEnv } from '../load-env';
import { settings, users } from './schema';

loadRootEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (see .env.example).');
  process.exit(1);
}

function resolveTimezone(): string {
  const fromEnv = process.env.SEED_TIMEZONE?.trim();
  if (fromEnv) return fromEnv;
  // Inside Docker this is usually UTC; set SEED_TIMEZONE (or change it in settings later).
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(sql);

try {
  const existing = await db.select({ id: users.id, name: users.name }).from(users).limit(1);

  if (existing[0]) {
    console.log(`✓ Seed skipped — journal owner "${existing[0].name}" already exists`);
  } else {
    await db.transaction(async (tx) => {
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
      console.log(`✓ Seeded journal owner "${user.name}" (${user.timezone})`);
    });
  }
} catch (error) {
  console.error('✗ Seed failed:', error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
