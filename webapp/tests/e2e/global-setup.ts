import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Fresh, migrated `journey_test` database with one seeded journal owner (timezone UTC). */
export default function globalSetup() {
  const TEST_DATABASE_URL =
    process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';
  const backendDir = fileURLToPath(new URL('../../../backend', import.meta.url));
  const env = {
    ...process.env,
    DATABASE_URL: TEST_DATABASE_URL,
    TEST_DATABASE_URL,
    SEED_TIMEZONE: 'UTC',
  };
  // Call the backend scripts directly (works whether or not pnpm is installed globally).
  const run = (script: string) =>
    execSync(`npx tsx ${script}`, { cwd: backendDir, env, stdio: 'inherit' });

  run('tests/support/prepare-test-db.ts');
  run('src/db/seed.ts');
}
