# Webapp tests

```
tests/
├─ unit/        Pure functions from src/ (dates, seasons, formatting…). Mirrors src/.
│               Run: pnpm test
├─ component/   (future) React components rendered in a DOM environment, e.g. with
│               Testing Library. Add the folder + include it in vitest.config.ts.
└─ e2e/         Playwright: real browser, real server (:3100), throwaway `journey_test` DB.
                Run: pnpm test:e2e (needs `docker compose up -d db`; first time:
                `npx playwright install chromium`)
```

- Unit/component files are `*.test.ts(x)`; e2e files are `*.spec.ts`.
- Import app code with the `@/` alias (`@/lib/season`), same as in `src/`.
- e2e tests share one database and run serially; use unique text per test rather than
  relying on a clean slate.
