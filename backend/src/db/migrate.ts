/**
 * Applies SQL migrations from backend/drizzle. Run with `pnpm db:migrate`
 * (the dev container runs it automatically on start-up).
 */
import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

import { loadRootEnv } from '../load-env';

loadRootEnv();

// Resolved from this file, so it works no matter which folder the script is run from.
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (see .env.example).');
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
  await migrate(drizzle(sql), { migrationsFolder });
  console.log('✓ Migrations applied');
} catch (error) {
  console.error('✗ Migration failed:', error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
