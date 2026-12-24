import { loadRootEnv } from '../load-env';
import { requireDatabaseUrl } from './cli';
import { seedOwner } from './setup';

loadRootEnv();

try {
  console.log(`✓ ${await seedOwner(requireDatabaseUrl())}`);
} catch (error) {
  console.error('✗ Seed failed:', error);
  process.exitCode = 1;
}
