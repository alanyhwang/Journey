import { defineConfig } from 'vitest/config';

/**
 * Unit tests (tests/unit): pure logic, no database. `pnpm test`
 * Integration tests (tests/integration) use vitest.int.config.ts.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
