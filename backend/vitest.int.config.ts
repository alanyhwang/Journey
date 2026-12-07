import { defineConfig } from 'vitest/config';

/**
 * Integration tests (tests/integration) against the throwaway `journey_test` database
 * (needs `docker compose up -d db`). Run with `pnpm test:int`.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    globalSetup: ['./tests/support/global-setup.ts'],
    env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL },
    // One shared database: run files one after another.
    fileParallelism: false,
  },
});
