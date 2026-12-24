import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { NextConfig } from 'next';

const repoRoot = resolve(process.cwd(), '..');

const rootEnv = join(repoRoot, '.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const pollIntervalMs = Number(process.env.NEXT_WATCH_POLL_MS ?? 0);

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  output: 'standalone',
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
