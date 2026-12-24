<h1 align="center"><img src="docs/images/logo.png" alt="Journey" width="288"></h1>

<p align="center"><b>You can't always choose your day. You can practise how you meet it.</b></p>

![An open journal over a pixel-art spring meadow, with gratitude entries on the left page, a reframed worry on the right, and a calendar beside it](docs/images/journal.png)

Life is stressful, and a stressed mind holds on to what went wrong. Journey was created to help you take an active part in what happens next. A positive mindset here doesn't mean pretending everything is fine. It's something you practise, a few lines at a time:

- **Notice what's good.** Write down the things you're grateful for, and Journey brings them back to you later.
- **Reframe what's hard.** Write what happened, look at the thought behind it, and find a fairer, kinder way to see it. This is called cognitive reframing.

It all happens in a journal set in a pixel-art meadow, where the seasons change and missing a day is fine.

## Your journal belongs to you

- **It lives on your computer.** Entries are stored in a database on your own machine. There is no account and no cloud sync.
- **You can download all of it.** **Settings → Download a backup (JSON)** saves every entry, tag, reframe, decoration, sticker and month note in one file. Import that file on another computer to carry on there.
- **You can print it.** **Settings → Printable journal (PDF)** lays out your pages to print or save as a PDF.
- **AI is optional and off by default.** You can use a model on your own computer. A cloud model gets your writing only after you agree, and only when you ask for its help.

To open Settings, click the wind chime, then *AI helper & more settings*.

## Set up in 3 steps

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it.
2. Open a terminal in this project's folder and run:

   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

3. Open <http://127.0.0.1:3000> and write your first entry.

The first run takes a few minutes. After that, Journey starts whenever Docker does. Run the same command again after you update the code or change a setting.

To stop Journey, run `docker compose -f docker-compose.prod.yml down`. Your journal is kept. **Don't add `-v`**, because that deletes it.

**Optional settings** go in a file named `.env` in the project folder:

```bash
SEED_USER_NAME=Alex    # your name; set it before the first run
JOURNEY_PORT=3000      # change this if port 3000 is taken
```

> Journey has no login, so it only accepts connections from your own computer. Don't expose it to a network. Downloaded backups aren't encrypted, so keep them somewhere private.

## Add an AI helper (optional)

The helper can ask you questions and suggest kinder thoughts while you reframe. It can also write a note about your month. Add one of these to `.env`, then run the command from step 2 again:

| Where it runs | Add to `.env` | Where your text goes |
|---|---|---|
| [Ollama](https://ollama.com) on your computer | `LLM_PROVIDER=local` | Stays on your computer |
| Anthropic | `LLM_PROVIDER=anthropic`<br>`ANTHROPIC_API_KEY=…` | Anthropic |
| OpenAI | `LLM_PROVIDER=openai`<br>`OPENAI_API_KEY=…`<br>`OPENAI_MODEL=…` | OpenAI |

A reframe is sent when you ask for help with it. A month note sends that month's entries, **including gratitude**. **Settings → Test connection** checks your setup without sending any journal text.

Journey is a tool for self-reflection, not a substitute for professional help.

<details>
<summary><b>More AI options</b>: other local servers, another computer, the secure gateway</summary>

- **LM Studio, llama.cpp, vLLM and others:** set `LOCAL_LLM_BASE_URL` to the server's OpenAI-compatible address, such as `http://host.docker.internal:1234/v1` for LM Studio. Set `LOCAL_LLM_MODEL` to choose a model. Otherwise Journey uses the first one the server lists.
- **Ollama on another computer (home network or Tailscale):** start Ollama there with `OLLAMA_HOST=0.0.0.0:11434`, then set `LOCAL_LLM_BASE_URL=http://<its address>:11434/v1`. Journey labels private-network and Tailscale addresses as local, but your text does travel to that computer.
- **Keys and limits:** API keys stay in `.env` and are never stored in the database or sent to the browser. Settings has an off switch and a monthly token cap for cloud use.

**Secure gateway** (`https://local.llm.home:8444/v1`): set `LLM_PROVIDER=local`, `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL=gemma4:26b-mlx` and `LOCAL_LLM_API_KEY`. Journey connects to `192.168.1.88` over TLS 1.3 (X25519MLKEM768, ML-DSA-65) and checks the hostname against a pinned public CA. On Windows, this mounts the CA from `%USERPROFILE%\.local-ai\ca.crt`:

```powershell
docker compose -f docker-compose.prod.yml -f docker-compose.secure-ai.yml up -d --build web
```

For development, use `docker-compose.yml` as the first file and leave out `--build`. The development container can also read the CA from `.local-ai/ca.crt` in the project. To test chat, streaming and cancellation there, run `docker compose exec web node /app/backend/scripts/test-local-ai.mjs`.

</details>

## For developers

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM and PostgreSQL 18.

`webapp/` holds the interface. `backend/` holds the data, business logic and AI providers, and the webapp uses it only through `backend/src/index.ts` (or `backend/src/shared.ts` in browser code). Both run in one Next.js server.

<details>
<summary><b>Run it with hot reload</b></summary>

You need Node.js 22.13 or later and pnpm 12 (`npm i -g pnpm@12`). Add this to `.env`:

```bash
DATABASE_URL=postgres://journey:journey@127.0.0.1:5433/journey
```

Then run:

```bash
docker compose up -d db
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

With this setup, a local AI server is at `http://127.0.0.1:11434/v1` (set `LOCAL_LLM_BASE_URL`).

To run everything in Docker instead, use `docker compose up --build`. Hot reload is slower there because it checks for changes every second (`NEXT_WATCH_POLL_MS`).

Development and the 3-step setup share the same journal database. On Windows, use `127.0.0.1` rather than `localhost`, which is slower with Docker.

</details>

<details>
<summary><b>Commands and tests</b></summary>

Run these from the project folder, after `pnpm install`.

| Command | What it does |
|---|---|
| `pnpm lint` · `pnpm typecheck` · `pnpm format` | Check and format the code |
| `pnpm test` | Unit tests |
| `pnpm test:int` · `pnpm test:e2e` | Integration and browser tests; need `docker compose up -d db` |
| `pnpm test:smoke` | Read-only check of a running Journey (`BASE_URL` to change the address) |
| `pnpm build` · `pnpm start` | Build and serve without Docker |
| `pnpm docker:prod` | Same as the command in step 2 |
| `pnpm db:generate` · `pnpm db:migrate` | Create a migration from `schema.ts` · apply migrations |
| `pnpm db:seed` | Create the journal owner if missing |
| `pnpm db:seed:demo` | Add demo entries for Nov 1 to Dec 5, 2026. Stops if that range has entries; `--keep` skips those days, `--replace` **deletes** the range first |
| `pnpm db:studio` | Browse the database. Adminer also works: `docker compose --profile tools up -d adminer`, then <http://127.0.0.1:8080> (server `db`, user and password `journey`) |
| `pnpm backup` | Save a full database dump to `backups/` |
| `pnpm restore <file> --yes` | **Replace** the journal with a dump |

If you used the 3-step setup, put `COMPOSE_FILE=docker-compose.prod.yml` before `pnpm backup` and `pnpm restore`.

Tests use a separate `journey_test` database and a mock AI server, so they never touch your journal or call a real model. Before the first browser test, run `cd webapp && npx playwright install chromium`.

</details>

More: [product plan](docs/plan.md) · [style guide and credits](docs/ASSETS.md) · [asset sources and licences](docs/asset-sources.md) · [backend tests](backend/tests/README.md) · [webapp tests](webapp/tests/README.md)
