import { and, eq, sql } from 'drizzle-orm';

import { monthOf, todayIn } from '../dates';
import { getDb } from '../db';
import { aiUsage } from '../db/schema';
import type { Owner } from '../users/owner';
import type { ProviderId } from './provider-id';
import type { Usage } from './types';

export interface MonthUsage {
  yearMonth: string;
  inputTokens: number;
  outputTokens: number;
  requests: number;
}

const thisMonth = (owner: Owner) => monthOf(todayIn(owner.timezone));

export async function recordUsage(owner: Owner, provider: ProviderId, usage: Usage): Promise<void> {
  await getDb()
    .insert(aiUsage)
    .values({
      userId: owner.id,
      yearMonth: thisMonth(owner),
      provider,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      requests: 1,
    })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.yearMonth, aiUsage.provider],
      set: {
        inputTokens: sql`${aiUsage.inputTokens} + ${usage.inputTokens}`,
        outputTokens: sql`${aiUsage.outputTokens} + ${usage.outputTokens}`,
        requests: sql`${aiUsage.requests} + 1`,
      },
    });
}

export async function getMonthUsage(owner: Owner): Promise<MonthUsage> {
  const yearMonth = thisMonth(owner);
  const [row] = await getDb()
    .select({
      inputTokens: sql<number>`coalesce(sum(${aiUsage.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${aiUsage.outputTokens}), 0)::int`,
      requests: sql<number>`coalesce(sum(${aiUsage.requests}), 0)::int`,
    })
    .from(aiUsage)
    .where(and(eq(aiUsage.userId, owner.id), eq(aiUsage.yearMonth, yearMonth)));
  return {
    yearMonth,
    inputTokens: row?.inputTokens ?? 0,
    outputTokens: row?.outputTokens ?? 0,
    requests: row?.requests ?? 0,
  };
}
