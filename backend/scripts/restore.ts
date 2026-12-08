/**
 * `pnpm restore <file> --yes` — puts a `pnpm backup` dump back into the database, replacing
 * what's there now. Runs psql inside the `db` container (no local Postgres tools needed).
 * For the production setup: COMPOSE_FILE=docker-compose.prod.yml pnpm restore <file> --yes
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { repoRoot } from '../src/load-env';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Usage: pnpm restore backups/journey-<timestamp>.sql --yes');
  process.exit(1);
}
const path = resolve(process.env.INIT_CWD ?? process.cwd(), file);
if (!existsSync(path)) {
  console.error(`✗ No such file: ${path}`);
  process.exit(1);
}
if (!args.includes('--yes')) {
  console.error(
    `This replaces everything in the journal with ${path}.\n` +
      'Make a fresh backup first (pnpm backup), then run again with --yes.',
  );
  process.exit(1);
}

const psql = spawn(
  'docker',
  [
    'compose',
    'exec',
    '-T',
    'db',
    'psql',
    '-U',
    'journey',
    '-d',
    'journey',
    '-q',
    '-v',
    'ON_ERROR_STOP=1',
  ],
  { cwd: repoRoot, stdio: ['pipe', 'inherit', 'inherit'] },
);
createReadStream(path).pipe(psql.stdin);
psql.on('error', (err) => {
  console.error('✗ Could not run docker:', err.message);
  process.exitCode = 1;
});
psql.on('close', (code) => {
  if (code === 0) console.log(`✓ Restored from ${path}`);
  else {
    console.error(`✗ psql exited with code ${code} — is the db container running?`);
    process.exitCode = 1;
  }
});
