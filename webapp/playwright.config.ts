import { defineConfig, devices } from '@playwright/test';

import { MOCK_CLOUD_HOST } from '../backend/tests/support/mock-cloud-host.mjs';

const PORT = 3100;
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
        NODE_OPTIONS: '--import ../backend/tests/support/mock-cloud-host.mjs',
        LLM_PROVIDER: 'local',
        LOCAL_LLM_BASE_URL: `http://127.0.0.1:${MOCK_LLM_PORT}/v1`,
        LOCAL_LLM_MODEL: '',
        ANTHROPIC_API_KEY: '',
        OPENAI_API_KEY: 'test-key',
        OPENAI_MODEL: 'mock-cloud',
        OPENAI_BASE_URL: `http://${MOCK_CLOUD_HOST}:${MOCK_LLM_PORT}/v1`,
        CRISIS_RESOURCES: '',
      },
    },
  ],
});
