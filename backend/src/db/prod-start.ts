import { setTimeout as sleep } from 'node:timers/promises';

import { requireDatabaseUrl } from './cli';
import { applyMigrations, seedOwner } from './setup';

const MAX_ATTEMPTS = 30;
const RETRY_DELAY_MS = 2000;
const POSTGRES_CANNOT_CONNECT_NOW = '57P03';
const DATABASE_STARTING_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', POSTGRES_CANNOT_CONNECT_NOW]);

const databaseUrl = requireDatabaseUrl();
const migrationsFolder = process.env.MIGRATIONS_DIR ?? './drizzle';

async function prepareDatabase(): Promise<void> {
  await applyMigrations(databaseUrl, migrationsFolder);
  console.log('✓ Migrations applied');
  console.log(`✓ ${await seedOwner(databaseUrl)}`);
}

async function prepareDatabaseOnceReachable(): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prepareDatabase();
    } catch (error) {
      const code = (error as { code?: string }).code;
      const isStillStarting = code !== undefined && DATABASE_STARTING_CODES.has(code);
      if (!isStillStarting || attempt >= MAX_ATTEMPTS) throw error;
      console.log(`… waiting for the database (${code})`);
      await sleep(RETRY_DELAY_MS);
    }
  }
}

try {
  await prepareDatabaseOnceReachable();
} catch (error) {
  console.error('✗ Start-up failed:', error);
  process.exit(1);
}
