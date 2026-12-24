import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from '../src/load-env';

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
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
