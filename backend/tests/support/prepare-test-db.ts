/**
 * Creates (if needed) and migrates the throwaway `journey_test` database used by integration
 * and end-to-end tests, then empties it. Your real journal database is never touched.
 *
 * `pnpm --filter @journey/backend test:db:prepare`, or used by the integration and e2e global setups.
 */
import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

import { loadRootEnv } from '../../src/load-env';

loadRootEnv();

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

export async function prepareTestDb(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const dbName = url.pathname.replace(/^\//, '');
  if (!/^[a-z0-9_]*test[a-z0-9_]*$/.test(dbName)) {
    throw new Error(`Refusing to prepare "${dbName}": test database names must contain "test".`);
  }

  // Connect to the maintenance database to create the test database if it's missing.
  const adminUrl = new URL(TEST_DATABASE_URL);
  adminUrl.pathname = '/postgres';
  const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} });
  try {
    const exists = await admin`select 1 from pg_database where datname = ${dbName}`;
    if (exists.length === 0) await admin.unsafe(`create database "${dbName}"`);
  } finally {
    await admin.end();
  }

  const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(sql), { migrationsFolder });
    await sql`truncate table users restart identity cascade`;
  } finally {
    await sql.end();
  }
}

// CLI: tsx tests/support/prepare-test-db.ts
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  prepareTestDb()
    .then(() =>
      console.log(`✓ Test database ready (${new URL(TEST_DATABASE_URL).pathname.slice(1)})`),
    )
    .catch((error) => {
      console.error('✗ Could not prepare the test database:', error);
      process.exitCode = 1;
    });
}
