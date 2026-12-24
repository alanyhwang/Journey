import { applyMigrations, seedOwner } from './setup';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('✗ DATABASE_URL is not set.');
  process.exit(1);
}
const migrationsFolder = process.env.MIGRATIONS_DIR ?? './drizzle';

for (let attempt = 1; ; attempt++) {
  try {
    await applyMigrations(url, migrationsFolder);
    console.log('✓ Migrations applied');
    console.log(`✓ ${await seedOwner(url)}`);
    break;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (attempt < 30 && (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === '57P03')) {
      console.log(`… waiting for the database (${code})`);
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }
    console.error('✗ Start-up failed:', error);
    process.exit(1);
  }
}
