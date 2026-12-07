import { existsSync } from 'node:fs';

import { defineConfig } from 'drizzle-kit';

// Pick up DATABASE_URL from the repo-root .env (existing env vars win).
if (existsSync('../.env')) process.loadEnvFile('../.env');

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    // Only needed by `db:studio` / introspection; `db:generate` works offline.
    url: process.env.DATABASE_URL ?? 'postgres://journey:journey@localhost:5433/journey',
  },
  strict: true,
  verbose: true,
});
