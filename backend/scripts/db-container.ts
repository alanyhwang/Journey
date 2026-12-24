import { spawn, type ChildProcess, type StdioOptions } from 'node:child_process';

import { repoRoot } from '../src/load-env';

const DATABASE_LOGIN = ['-U', 'journey', '-d', 'journey'];

export function spawnInDbContainer(
  program: 'pg_dump' | 'psql',
  options: string[],
  stdio: StdioOptions,
): ChildProcess {
  return spawn('docker', ['compose', 'exec', '-T', 'db', program, ...DATABASE_LOGIN, ...options], {
    cwd: repoRoot,
    stdio,
  });
}

export function reportOutcome(child: ChildProcess, program: string, successMessage: string): void {
  child.on('error', (error) => {
    console.error('✗ Could not run docker:', error.message);
    process.exitCode = 1;
  });
  child.on('close', (code) => {
    if (code === 0) {
      console.log(`✓ ${successMessage}`);
      return;
    }
    console.error(`✗ ${program} exited with code ${code} — is the db container running?`);
    process.exitCode = 1;
  });
}
