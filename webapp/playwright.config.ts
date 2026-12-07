import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests. Runs its own `next dev` on port 3100 against the throwaway
 * `journey_test` database (needs `docker compose up -d db`), so your real journal is
 * never touched. Run with `pnpm test:e2e`.
 */
const PORT = 3100;
/** A mock OpenAI-compatible LLM server (backend/tests/support/mock-llm.mjs) for AI tests. */
const MOCK_LLM_PORT = 3199;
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
  webServer: [
    {
      command: `node ../backend/tests/support/mock-llm.mjs ${MOCK_LLM_PORT}`,
      url: `http://127.0.0.1:${MOCK_LLM_PORT}/v1/models`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npx next dev --port ${PORT}`,
      url: `http://localhost:${PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        DATABASE_URL: TEST_DATABASE_URL,
        NEXT_TELEMETRY_DISABLED: '1',
        // AI goes to the mock; your real .env keys are blanked for tests (set vars win over .env).
        LLM_PROVIDER: 'local',
        LOCAL_LLM_BASE_URL: `http://127.0.0.1:${MOCK_LLM_PORT}/v1`,
        LOCAL_LLM_MODEL: '',
        ANTHROPIC_API_KEY: '',
        OPENAI_API_KEY: '',
        OPENAI_MODEL: '',
        CRISIS_RESOURCES: '',
      },
    },
  ],
});
