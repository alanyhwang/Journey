import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';

export function resetTestDatabase(): void {
  const backendDir = fileURLToPath(new URL('../../../../backend', import.meta.url));
  const env = {
    ...process.env,
    DATABASE_URL: TEST_DATABASE_URL,
    TEST_DATABASE_URL,
    SEED_TIMEZONE: 'UTC',
  };
  const run = (script: string) =>
    execSync(`npx tsx ${script}`, { cwd: backendDir, env, stdio: 'pipe' });

  run('tests/support/prepare-test-db.ts');
  run('src/db/seed.ts');
}
