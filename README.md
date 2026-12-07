# Journey 🌼

A cozy, hand-drawn gratitude & cognitive-reframing journal. Personal, local-first, single-user.

- Product plan: [plan.md](plan.md)
- Style guide & asset credits: [ASSETS.md](ASSETS.md)
- Asset sources & licences: [docs/asset-sources.md](docs/asset-sources.md)

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · PostgreSQL 18 · Vitest · Docker Compose · pnpm workspace.

## Project layout

```
journey/
├─ webapp/            @journey/webapp: Next.js UI (pages, components, styles, scene logic)
│  └─ src/            app/ (routes + thin API handlers), components/, lib/
├─ backend/           @journey/backend: server-side code the webapp imports
│  ├─ src/            db/ (schema, migrate, seed), auth/, env.ts, index.ts (public API)
│  ├─ drizzle/        SQL migrations
│  └─ scripts/        backup.ts
├─ docker/            Dockerfile.dev, dev-entrypoint.sh
├─ docs/             research notes
├─ docker-compose.yml · .env.example · package.json (workspace scripts)
└─ plan.md · ASSETS.md
```

**Rule of thumb:** UI and anything that runs in the browser goes in `webapp/`. Data, business logic, AI providers and anything with secrets goes in `backend/`, exposed only through `backend/src/index.ts`. The webapp's route handlers stay thin and call backend functions. Both run in one Next.js server: the backend is a workspace package, not a separate service.

One `.env` at the repo root serves both packages.

## Getting started

```bash
cp .env.example .env        # then edit if you like (AI provider, your name, timezone)
```

### Option A: everything in Docker (simplest)

```bash
docker compose up --build
```

Open <http://localhost:3000>. On start-up the `web` container installs dependencies, applies migrations, seeds the journal owner and starts the dev server.

Health check: <http://localhost:3000/api/health>.

> Docker Desktop on Windows/macOS doesn't forward file-change events into containers, so the
> dev server **polls** for changes (`NEXT_WATCH_POLL_MS`, default 1000 ms). Hot reload works but
> is slower than Option B.

### Option B: database in Docker, app on the host (fastest hot reload)

Needs Node.js 22.13+ or 24 LTS, plus pnpm 12 (`npm i -g pnpm@12`).

```bash
docker compose up -d db
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

### Optional tools

```bash
docker compose --profile tools up -d adminer   # DB browser at http://localhost:8080 (server: db, user/pass: journey)
pnpm db:studio                                 # Drizzle Studio
```

## Scripts

Run from the repo root (they delegate to the right package). Inside a package, its own `pnpm <script>` works too.

| Script | What it does |
|---|---|
| `pnpm dev` | Next.js dev server (webapp) |
| `pnpm build` / `pnpm start` | Production build / serve (webapp) |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | ESLint · TypeScript · Vitest, in every package |
| `pnpm format` | Prettier (with Tailwind class sorting) |
| `pnpm db:generate` | Create a SQL migration from `backend/src/db/schema.ts` changes |
| `pnpm db:migrate` | Apply migrations in `backend/drizzle/` |
| `pnpm db:seed` | Create the journal owner + settings if missing |
| `pnpm backup` | `pg_dump` the database into `backups/` (git-ignored) |

## Security note

Journey has **no login** (single-user by design). All Docker ports are bound to `127.0.0.1`, so don't expose it on a network until auth is added (see plan §7.3 and §8).
