import { fileURLToPath } from 'node:url';

import { loadRootEnv } from '../load-env';
import { requireDatabaseUrl } from './cli';
import { applyMigrations } from './setup';

loadRootEnv();

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

try {
  await applyMigrations(requireDatabaseUrl(), migrationsFolder);
  console.log('✓ Migrations applied');
} catch (error) {
  console.error('✗ Migration failed:', error);
  process.exitCode = 1;
}
