<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Frontend architecture rules

Journey's webapp is Next.js 16 (App Router), React 19, TypeScript and Tailwind 4 over `@journey/backend`. These rules cover everything in `webapp/src` and `webapp/tests`.

## Core principle: separate UI from logic

A component renders. Hooks, reducers and plain modules own state, side effects and calculations. Match the abstraction to the complexity: a single `useState` toggle can stay in the view.

| What you are building              | Pattern                                                   | Where the logic lives                                                              |
| :--------------------------------- | :-------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Static or props-only UI            | Component (`day-cell.tsx`)                                | Nowhere: props in, JSX out                                                         |
| Local UI or form logic             | Hook + view (`use-search-filters.ts` + `search-view.tsx`) | The hook owns state, handlers and derived values                                   |
| Data a page needs                  | Server Component                                          | The `page.tsx` or `layout.tsx` calls `@journey/backend` and passes plain data down |
| Changing data                      | Server Action (`src/app/actions`)                         | The action returns a typed result and calls `refresh()` when the page must reload  |
| Data loaded while the page is open | Route handler + client module (`src/lib/api`)             | The client module owns `fetch` and maps failures to typed results                  |
| State shared across a subtree      | Context provider + narrow hook (`useUndo`)                | The provider owns state, consumers call the narrow hook                            |
| State outside React                | `useSyncExternalStore` hook (`use-journal-position.ts`)   | A small store module                                                               |
| Multi-step or streaming flow       | Reducer or controller + hook + view                       | Pure transitions in a plain `.ts` file, wiring in the hook                         |
| Canvas, audio and animation        | Framework-free module in `src/lib` + adapter hook         | The module knows nothing about React                                               |

There is no query, state-machine or store library here, and none is needed at this size. Ask before adding one.

## `useEffect` only for external systems

`useEffect` synchronizes with something React does not control: the DOM, timers, `ResizeObserver`, media queries, audio, canvas, browser storage.

- Initial data comes from Server Components. Browser-side loading lives in a dedicated hook that calls `src/lib/api`, never in a view.
- Compute derived values during render.
- Do work caused by the user in the event handler or form action that caused it, not in an effect watching for the result.
- Do not mirror props into state. Lift the state, reset with `key`, or read the prop. Where local edits must survive until new server data arrives, compare with the previous prop during render, inside a hook.
- Every effect lives in a hook named for what it synchronizes (`useDismiss`, `useMediaQuery`), never inline in a component. Generic ones go in `src/hooks`, feature ones beside the feature.

## Boundaries

- Files are kebab-case. A feature's views, hooks and types sit together in `src/components/<feature>`. Pure logic goes in `src/lib`, shared primitives in `src/components/ui`, static art in `src/data`.
- Client code imports from `@journey/backend/shared` only. `@journey/backend` is for Server Components, actions and route handlers.
- Imports go one way: view → hook → `src/lib`, `src/lib/api` or `src/app/actions`. `src/lib` never imports from `src/components`.
- Views never call `fetch`, read an HTTP status or parse a response. Failures reach JSX as typed states or friendly messages.
- Model async UI as one discriminated union (`idle | loading | ready | error`), not several booleans that can disagree.
- Callbacks passed between our components take domain values (`onFilterChange(filters)`). DOM events stop at the element that raised them. Low-level pointer and keyboard hooks may take React events.
- Pointer drags write to the element once per animation frame and commit to React state on release. Setting state on every move makes the open book lag.
- Keep context values memoized, and pass the narrowest prop that works.
- Split a component when its logic hides its layout, or when it holds more than one screenful of JSX.

## No comments

Code explains itself. Do not write comments of any kind, including JSDoc, JSX comments, section banners and commented-out code, in any code or configuration file. When something needs explaining:

- name it: a well-named constant, function or type replaces the sentence
- test it: put a surprising requirement in a test title
- document it: put setup and design rationale in `README.md` or `docs/`

The only exceptions are lines a tool reads, such as `# syntax=` in a Dockerfile, a shebang, or `--> statement-breakpoint` in a migration. Fix the cause of a lint or type error instead of suppressing it.

## Project conventions that are easy to break

- `data-sound="tick"` on an element plays that sound when pressed. Do not also call `play()` for it.
- The page wrapper ignores pointer events so the meadow stays clickable. Interactive areas opt back in with `pointer-events-auto`.
- Motion respects `reducedMotion` from `usePreferences()`.
- AI being unavailable must never block writing by hand. Entry text goes to a cloud provider only after consent, and is never logged.
- "Today" comes from the server in the user's timezone. Do not derive it from the browser clock.
- Keep accessible names and `data-testid` values stable: the browser tests rely on them.

## Testing

- Pure logic, reducers and `src/lib` modules: Vitest in `tests/unit`, mirroring `src`, without rendering React.
- User-visible behavior: Playwright in `tests/e2e`, queried by role and accessible name.
- Test outcomes, not internal state names or hook calls.

## Before finishing a UI change

- No effect was added for fetching in a view, for derived state or for reacting to a user action.
- Transport errors become typed states before they reach JSX.
- No comments were added.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, and `pnpm test:e2e` passes for behavior changes.
