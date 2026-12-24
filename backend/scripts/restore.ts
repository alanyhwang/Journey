import { createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { reportOutcome, spawnInDbContainer } from './db-container';

function exitWith(message: string): never {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith('--'));
if (!file) exitWith('Usage: pnpm restore backups/journey-<timestamp>.sql --yes');

const path = resolve(process.env.INIT_CWD ?? process.cwd(), file);
if (!existsSync(path)) exitWith(`✗ No such file: ${path}`);

if (!args.includes('--yes')) {
  exitWith(
    `This replaces everything in the journal with ${path}.\n` +
      'Make a fresh backup first (pnpm backup), then run again with --yes.',
  );
}

const psql = spawnInDbContainer(
  'psql',
  ['-q', '-v', 'ON_ERROR_STOP=1'],
  ['pipe', 'inherit', 'inherit'],
);
if (psql.stdin) createReadStream(path).pipe(psql.stdin);
reportOutcome(psql, 'psql', `Restored from ${path}`);
