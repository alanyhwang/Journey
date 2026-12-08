/**
 * Applies SQL migrations from backend/drizzle. Run with `pnpm db:migrate`
 * (the dev container runs it automatically on start-up).
 */
import { fileURLToPath } from 'node:url';

import { loadRootEnv } from '../load-env';
import { applyMigrations } from './setup';

loadRootEnv();

// Resolved from this file, so it works no matter which folder the script is run from.
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (see .env.example).');
  process.exit(1);
}

try {
  await applyMigrations(url, migrationsFolder);
  console.log('✓ Migrations applied');
} catch (error) {
  console.error('✗ Migration failed:', error);
  process.exitCode = 1;
}
