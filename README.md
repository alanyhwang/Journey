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
│  ├─ src/            app/ (routes + thin API handlers), components/, lib/
│  └─ tests/          unit/, e2e/ (Playwright), component/ later — see webapp/tests/README.md
├─ backend/           @journey/backend: server-side code the webapp imports
│  ├─ src/            db/ (schema, migrate, seed), auth/, env.ts, index.ts (public API)
│  ├─ drizzle/        SQL migrations
│  ├─ scripts/        backup.ts
│  └─ tests/          unit/, integration/, support/ — see backend/tests/README.md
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

Open <http://127.0.0.1:3000>. On start-up the `web` container installs dependencies, applies migrations, seeds the journal owner and starts the dev server.

> **Use `127.0.0.1` rather than `localhost`** on Windows: `localhost` tries IPv6 first, which Docker
> doesn't listen on, and every new connection waits about 0.2 s before falling back.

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

### Production (the optimised server)

```bash
docker compose -f docker-compose.prod.yml up -d --build   # or: pnpm docker:prod
```

Builds a small production image (`docker/Dockerfile`: standalone Next.js server, runs as a non-root user, about 300 MB) that applies migrations and seeds the owner on start-up, then serves on <http://127.0.0.1:3000> (`JOURNEY_PORT` changes the port). It uses the same project name and database volume as the dev setup, so it **takes over with your journal intact**; `docker compose up -d` switches back to dev. The database isn't published to the host in production. Check a running instance with `pnpm test:smoke` (read-only; `BASE_URL=http://127.0.0.1:3000` by default).

### Optional tools

```bash
docker compose --profile tools up -d adminer   # DB browser at http://localhost:8080 (server: db, user/pass: journey)
pnpm db:studio                                 # Drizzle Studio
```

## AI helper for reframes (optional)

Journey can reflect with you and suggest kinder thoughts while you write a reframe (plan §5). It never touches gratitude entries, and only sends a reframe when you press a button. Pick a provider in `.env`:

| Provider | `.env` | Where your text goes |
|---|---|---|
| **Local** (Ollama, LM Studio, llama.cpp, vLLM…) | `LLM_PROVIDER=local`, `LOCAL_LLM_BASE_URL` (from Docker: `http://host.docker.internal:11434/v1` for Ollama, `:1234/v1` for LM Studio), optional `LOCAL_LLM_MODEL` | 🏠 Stays on your machine |
| **Anthropic** | `LLM_PROVIDER=anthropic`, `ANTHROPIC_API_KEY` (model defaults to `claude-haiku-5-5`) | ☁️ Anthropic, after you consent |
| **OpenAI** | `LLM_PROVIDER=openai`, `OPENAI_API_KEY`, `OPENAI_MODEL` (a small, fast one) | ☁️ OpenAI, after you consent |

Ollama on another computer (your LAN or Tailscale) works too: make Ollama listen on the network (`OLLAMA_HOST=0.0.0.0:11434`, or "Expose Ollama to the network" in its settings) and use that computer's address, e.g. `http://100.101.102.103:11434/v1` or `http://my-mac.tailXXXX.ts.net:11434/v1`. Private-network and Tailscale addresses count as 🏠 local.

Then apply it with `docker compose up -d web` (a plain `restart` doesn't re-read `.env`). In **Settings** (wind chime → *AI helper & more settings*) you can switch between configured providers, set the model, **Test connection**, turn the helper off, and set a monthly token cap for cloud use. API keys stay in `.env`; they're never stored in the database or sent to the browser. A crisis check runs in the app before anything is sent to a model (plan §5.6).

### Secure Local AI on the Mac

For the Mac gateway at `https://local.llm.home:8444/v1`, set `LLM_PROVIDER=local`,
`LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL=gemma4:26b-mlx`, and `LOCAL_LLM_API_KEY`
in the root `.env`. Journey connects to `192.168.1.88` and verifies the hostname
`local.llm.home` against the pinned public CA. This address mapping applies only
to Journey. The gateway uses TLS 1.3, X25519MLKEM768 and ML-DSA-65.

On Windows the backend reads the public CA from `%USERPROFILE%\.local-ai\ca.crt`.
To mount it read-only in Docker, include the Compose override when starting the web service:

```powershell
docker compose -f docker-compose.yml -f docker-compose.secure-ai.yml up -d web
```

For production, use `docker-compose.prod.yml` as the first file and add `--build`.
The development container can also read a verified public CA from `.local-ai/ca.crt`
in the project. Git and Docker builds exclude this directory.

**Settings → Test connection** checks model discovery. To test ordinary chat,
streaming and client cancellation with a synthetic prompt in the development
container using the read-only mount, run `docker compose exec web node /app/backend/scripts/test-local-ai.mjs`.

## Your data

- **Backup in the app:** Settings → *Your data* → **Download a backup (JSON)**: every entry, tag, reframe (with its AI help), decoration, unlocked sticker and month note. No API keys (they're never in the database).
- **Import:** Settings → *Import a backup*. It's **merged** into the journal: entries you already have are kept as they are, so importing the same file twice is harmless. Use it to move to a new machine or restore lost days. Settings aren't changed.
- **Printable journal / PDF:** Settings → *Printable journal (PDF)* opens every written day laid out for paper (pick a date range); **Print / Save as PDF** and choose *Save as PDF* in the print dialog.
- **Database backups:** `pnpm backup` writes a `pg_dump` to `backups/`; `pnpm restore backups/<file>.sql --yes` puts one back (replacing what's there, so back up first). For the production setup prefix them with `COMPOSE_FILE=docker-compose.prod.yml`.

## Scripts

Run from the repo root (they delegate to the right package). Inside a package, its own `pnpm <script>` works too.

| Script | What it does |
|---|---|
| `pnpm dev` | Next.js dev server (webapp) |
| `pnpm build` / `pnpm start` | Production build / serve (webapp) |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | ESLint · TypeScript · Vitest unit tests, in every package |
| `pnpm test:int` | Backend integration tests against the throwaway `journey_test` database |
| `pnpm test:e2e` | Playwright end-to-end tests (own dev server on :3100, `journey_test` database) |
| `pnpm format` | Prettier (with Tailwind class sorting) |
| `pnpm db:generate` | Create a SQL migration from `backend/src/db/schema.ts` changes |
| `pnpm db:migrate` | Apply migrations in `backend/drizzle/` |
| `pnpm db:seed` | Create the journal owner + settings if missing |
| `pnpm db:seed:demo` | Fill Nov 1 – Dec 5, 2026 with demo entries (2+ days a week, 1–5 gratitudes, 0–2 reframes). Refuses if that range has entries; `--keep` leaves those days as they are, `--replace` clears the range first. Never touches Dec 6 onwards |
| `pnpm backup` | `pg_dump` the database into `backups/` (git-ignored) |
| `pnpm restore <file> --yes` | Restore a `pnpm backup` dump (replaces the current journal) |
| `pnpm docker:prod` | Build and start the production image (`docker-compose.prod.yml`) |
| `pnpm test:smoke` | Read-only smoke test of a running instance (`BASE_URL`, default http://127.0.0.1:3000) |

## Tests

Unit tests need nothing. Integration and end-to-end tests need the database container (`docker compose up -d db`) and use a **separate `journey_test` database** that they create, migrate and wipe themselves, so your real journal is never touched. AI tests talk to a small mock LLM server (`backend/tests/support/mock-llm.mjs`), never a real model. The first time, install the browser for e2e: `cd webapp && npx playwright install chromium`.

## Security note

Journey has **no login** (single-user by design). All Docker ports are bound to `127.0.0.1`, so don't expose it on a network until auth is added (see plan §7.3 and §8).
