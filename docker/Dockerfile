# syntax=docker/dockerfile:1
# Production image (plan §6, phase 9): a small, self-contained Next.js server plus a bundled
# start-up script that applies migrations and seeds the journal owner. Used by
# docker-compose.prod.yml. The development image is Dockerfile.dev.

FROM node:24-alpine AS base
RUN npm install -g pnpm@12.26.0
ENV NEXT_TELEMETRY_DISABLED=1 \
    PNPM_CONFIG_STORE_DIR=/pnpm-store
WORKDIR /app

# ── 1. dependencies (cached until a package.json or the lockfile changes) ──
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY webapp/package.json webapp/
COPY backend/package.json backend/
RUN --mount=type=cache,id=journey-pnpm,target=/pnpm-store pnpm install --frozen-lockfile

# ── 2. build: the standalone web server and the start-up script ──
FROM deps AS build
COPY . .
RUN pnpm --filter @journey/webapp build \
 && pnpm --filter @journey/backend build:start

# ── 3. runtime: only what's needed to run, as an unprivileged user ──
FROM node:24-alpine AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
RUN addgroup -S journey && adduser -S -G journey journey
COPY --from=build --chown=journey:journey /app/webapp/.next/standalone ./
COPY --from=build --chown=journey:journey /app/webapp/.next/static ./webapp/.next/static
COPY --from=build --chown=journey:journey /app/backend/drizzle ./drizzle
COPY --from=build --chown=journey:journey /app/backend/dist/prod-start.mjs ./prod-start.mjs
USER journey
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["sh", "-c", "node prod-start.mjs && exec node webapp/server.js"]
