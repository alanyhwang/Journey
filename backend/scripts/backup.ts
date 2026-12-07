/**
 * `pnpm backup` — dumps the Journey database to backups/journey-<timestamp>.sql
 * using pg_dump inside the running `db` container (no local Postgres tools needed).
 * Restore: docker compose exec -T db psql -U journey -d journey < backups/<file>.sql
 */
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from '../src/load-env';

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
// Always the repo-root backups/ folder (git-ignored), whichever folder the script runs from.
const dir = join(repoRoot, 'backups');
const file = join(dir, `journey-${stamp}.sql`);
mkdirSync(dir, { recursive: true });

const out = createWriteStream(file);
const dump = spawn(
  'docker',
  [
    'compose',
    'exec',
    '-T',
    'db',
    'pg_dump',
    '-U',
    'journey',
    '-d',
    'journey',
    '--clean',
    '--if-exists',
  ],
  // Run from the repo root so `docker compose` finds docker-compose.yml.
  { cwd: repoRoot, stdio: ['ignore', 'pipe', 'inherit'] },
);

dump.stdout.pipe(out);
dump.on('error', (err) => {
  console.error('✗ Could not run docker:', err.message);
  process.exitCode = 1;
});
dump.on('close', (code) => {
  if (code === 0) {
    console.log(`✓ Backup written to ${file}`);
  } else {
    console.error(`✗ pg_dump exited with code ${code} — is the db container running?`);
    process.exitCode = 1;
  }
});
