import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { getEnv } from '../env';
import * as schema from './schema';

export type Db = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DbExecutor = Db | Transaction;

const globalReusedAcrossHotReloads = globalThis as unknown as { journeyDb?: Db };

export function getDb(): Db {
  if (!globalReusedAcrossHotReloads.journeyDb) {
    const sql = postgres(getEnv().DATABASE_URL, { max: 10 });
    globalReusedAcrossHotReloads.journeyDb = drizzle(sql, { schema });
  }
  return globalReusedAcrossHotReloads.journeyDb;
}

export { schema };
