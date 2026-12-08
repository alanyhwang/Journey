import { defineConfig, devices } from '@playwright/test';

/**
 * Read-only smoke test against an already running Journey (e.g. the production container):
 *   BASE_URL=http://127.0.0.1:3000 pnpm test:smoke
 * It only opens pages and checks they work — it never writes to the journal.
 */
export default defineConfig({
  testDir: './tests/smoke',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:3000',
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
});
