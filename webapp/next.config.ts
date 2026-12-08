import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { NextConfig } from 'next';

/** Repo root: the pnpm workspace that holds webapp/, backend/ and the shared .env. */
const repoRoot = resolve(process.cwd(), '..');

/*
 * One .env for the whole repo lives at the root, but Next.js only auto-loads .env files
 * from its own folder (webapp/). Load the root one here; variables already set
 * (e.g. by Docker Compose) win.
 */
const rootEnv = join(repoRoot, '.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

/**
 * File-watch polling for `next dev` inside Docker.
 *
 * Docker Desktop on Windows/macOS often fails to forward file-change events from
 * bind-mounted source into the container, so Fast Refresh never fires. Polling is a
 * last resort (Next.js docs: it costs CPU and adds latency), so it is only enabled
 * when NEXT_WATCH_POLL_MS is set — docker-compose sets it for the `web` service.
 * Running `pnpm dev` directly on the host needs no polling.
 */
const pollIntervalMs = Number(process.env.NEXT_WATCH_POLL_MS ?? 0);

const nextConfig: NextConfig = {
  // The dev server only trusts localhost by default; 127.0.0.1 is the faster address on
  // Windows (README), so let its hot reload connect too. No effect on production.
  allowedDevOrigins: ['127.0.0.1'],
  // Minimal self-contained server bundle for the production image (docker/Dockerfile).
  output: 'standalone',
  // Trace files from the whole workspace so @journey/backend lands in the standalone output.
  outputFileTracingRoot: repoRoot,
  turbopack: {
    root: repoRoot,
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
  ...(pollIntervalMs > 0 ? { watchOptions: { pollIntervalMs } } : {}),
};

export default nextConfig;
