import { createWriteStream, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from '../src/load-env';
import { reportOutcome, spawnInDbContainer } from './db-container';

const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupsFolder = join(repoRoot, 'backups');
const file = join(backupsFolder, `journey-${timestamp}.sql`);
mkdirSync(backupsFolder, { recursive: true });

const dump = spawnInDbContainer(
  'pg_dump',
  ['--clean', '--if-exists'],
  ['ignore', 'pipe', 'inherit'],
);
dump.stdout?.pipe(createWriteStream(file));
reportOutcome(dump, 'pg_dump', `Backup written to ${file}`);
