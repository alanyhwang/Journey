import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { getEnv } from '../env';
import * as schema from './schema';

export type Db = PostgresJsDatabase<typeof schema>;

// Keep one pool across hot reloads in dev (each reload would otherwise open a new pool).
const globalForDb = globalThis as unknown as { journeySql?: postgres.Sql; journeyDb?: Db };

/** Lazily-created Drizzle client. Lazy so importing this module never needs DATABASE_URL. */
export function getDb(): Db {
  if (!globalForDb.journeyDb) {
    const sql = postgres(getEnv().DATABASE_URL, { max: 10 });
    globalForDb.journeySql = sql;
    globalForDb.journeyDb = drizzle(sql, { schema });
  }
  return globalForDb.journeyDb;
}

export { schema };
