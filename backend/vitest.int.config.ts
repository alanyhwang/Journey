import { defineConfig } from 'vitest/config';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    globalSetup: ['./tests/support/global-setup.ts'],
    env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL },
    fileParallelism: false,
  },
});
