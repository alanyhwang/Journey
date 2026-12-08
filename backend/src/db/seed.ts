/**
 * Idempotent seed: creates the single journal owner + their settings if missing.
 * Run with `pnpm db:seed` (the dev container runs it automatically on start-up).
 */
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
