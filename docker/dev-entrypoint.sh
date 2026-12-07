#!/bin/sh
# Start-up for the `web` dev container: install deps, migrate + seed (backend), then run the webapp.
set -e

echo "› Installing workspace dependencies…"
pnpm install --frozen-lockfile

echo "› Applying database migrations…"
pnpm db:migrate

echo "› Seeding journal owner (skipped if present)…"
pnpm db:seed

echo "› Starting Next.js dev server on http://localhost:3000"
cd webapp
exec pnpm exec next dev --hostname 0.0.0.0 --port 3000
