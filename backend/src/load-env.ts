import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path of the repository root (the folder holding docker-compose.yml and .env). */
export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

/**
 * Loads the repo-root `.env` for CLI scripts (migrate, seed, backup) run on the host.
 * Variables already set in the environment win, so Docker Compose's own values are kept.
 */
export function loadRootEnv(): void {
  const file = join(repoRoot, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}
