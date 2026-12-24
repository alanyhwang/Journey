import { loadRootEnv } from '../load-env';
import { seedOwner } from './setup';

loadRootEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (see .env.example).');
  process.exit(1);
}

try {
  console.log(`✓ ${await seedOwner(url)}`);
} catch (error) {
  console.error('✗ Seed failed:', error);
  process.exitCode = 1;
}
