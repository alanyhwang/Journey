import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests. Runs its own `next dev` on port 3100 against the throwaway
 * `journey_test` database (needs `docker compose up -d db`), so your real journal is
 * never touched. Run with `pnpm test:e2e`.
 */
const PORT = 3100;
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey_test';

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Deterministic "today": the app follows the browser's timezone.
    timezoneId: 'UTC',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: `npx next dev --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { DATABASE_URL: TEST_DATABASE_URL, NEXT_TELEMETRY_DISABLED: '1' },
  },
});
