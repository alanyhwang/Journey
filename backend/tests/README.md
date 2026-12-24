# Backend tests

```
tests/
├─ unit/          Pure logic, no database. Mirrors src/ (unit/journal/mood.test.ts → src/journal/mood.ts).
│                 Run: pnpm test
├─ integration/   Services against a real Postgres (the throwaway `journey_test` database).
│                 Mirrors src/ too. Run: pnpm test:int (needs `docker compose up -d db`)
└─ support/       Shared helpers, not tests: test-db preparation, global setup, fixtures.
```

- Name every test file `*.test.ts`. The folder decides which runner picks it up:
  `vitest.config.ts` covers `unit/`, `vitest.int.config.ts` covers `integration/`.
- Import the code under test with relative paths into `src/` (e.g. `../../../src/journal/entries`).
- Integration tests must only touch `journey_test`: use `resetDb()` / `createTestUser()` from
  `support/db.ts`. They refuse to run against a database without "test" in its name.
- `support/prepare-test-db.ts` is shared with the webapp's e2e setup.
