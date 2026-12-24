import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { getEnv } from '../env';
import * as schema from './schema';

export type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { journeySql?: postgres.Sql; journeyDb?: Db };

export function getDb(): Db {
  if (!globalForDb.journeyDb) {
    const sql = postgres(getEnv().DATABASE_URL, { max: 10 });
    globalForDb.journeySql = sql;
    globalForDb.journeyDb = drizzle(sql, { schema });
  }
  return globalForDb.journeyDb;
}

export { schema };
