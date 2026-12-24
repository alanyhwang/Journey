import { fileURLToPath } from 'node:url';

import { loadRootEnv } from '../load-env';
import { applyMigrations } from './setup';

loadRootEnv();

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
