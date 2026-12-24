import { and, count, countDistinct, eq, inArray, isNull, sql } from 'drizzle-orm';

import { getDb, type DbExecutor } from '../db';
import {
  entries,
  interactionCounts,
  journalDays,
  reframeDetails,
  stickerUnlocks,
  users,
} from '../db/schema';
import { STICKER_SLUGS, STICKERS, type StickerSlug } from '../decorations/catalog';
import { JournalError } from '../errors';
import type { Owner } from '../users/owner';
import {
  isInteractionKind,
  metRules,
  REWARD_RULES,
  seasonOfMonth,
  STARTER_STICKERS,
  type InteractionKind,
  type RewardStat,
} from './rules';

export interface RewardsView {
  unlocked: StickerSlug[];
  locked: { slug: StickerSlug; hint: string }[];
  fresh: { slug: StickerSlug; note: string }[];
}

const isStickerSlug = (slug: string): slug is StickerSlug => slug in STICKERS;

async function countWriting(tx: DbExecutor, owner: Owner) {
  const [totals] = await tx
    .select({
      entries: count(entries.id),
      gratitude: sql<number>`count(*) filter (where ${entries.type} = 'gratitude')`,
      writtenDays: countDistinct(journalDays.id),
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(eq(journalDays.userId, owner.id));
  return {
    entries: Number(totals?.entries ?? 0),
    gratitude: Number(totals?.gratitude ?? 0),
    writtenDays: Number(totals?.writtenDays ?? 0),
  };
}

async function countCompleteReframes(tx: DbExecutor, owner: Owner): Promise<number> {
  const [row] = await tx
    .select({ total: count() })
    .from(reframeDetails)
    .innerJoin(entries, eq(entries.id, reframeDetails.entryId))
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(and(eq(journalDays.userId, owner.id), eq(reframeDetails.status, 'complete')));
  return row?.total ?? 0;
}

async function countEntriesWrittenAfterTheirDay(tx: DbExecutor, owner: Owner): Promise<number> {
  const [row] = await tx
    .select({ total: count() })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(
      and(
        eq(journalDays.userId, owner.id),
        sql`(${entries.createdAt} at time zone ${owner.timezone})::date > ${journalDays.date}`,
      ),
    );
  return row?.total ?? 0;
}

async function findWrittenMonths(tx: DbExecutor, owner: Owner): Promise<number[]> {
  const rows = await tx
    .selectDistinct({ month: sql<number>`extract(month from ${journalDays.date})::int` })
    .from(journalDays)
    .innerJoin(entries, eq(entries.journalDayId, journalDays.id))
    .where(eq(journalDays.userId, owner.id));
  return rows.map((row) => Number(row.month));
}

async function findInteractions(tx: DbExecutor, owner: Owner) {
  return tx
    .select({ kind: interactionCounts.kind, count: interactionCounts.count })
    .from(interactionCounts)
    .where(eq(interactionCounts.userId, owner.id));
}

async function findHemisphere(tx: DbExecutor, owner: Owner) {
  const [user] = await tx
    .select({ hemisphere: users.hemisphere })
    .from(users)
    .where(eq(users.id, owner.id));
  return user?.hemisphere ?? 'northern';
}

async function collectRewardStats(
  tx: DbExecutor,
  owner: Owner,
): Promise<Partial<Record<RewardStat, number>>> {
  const [writing, reframesComplete, backfills, writtenMonths, interactions, hemisphere] =
    await Promise.all([
      countWriting(tx, owner),
      countCompleteReframes(tx, owner),
      countEntriesWrittenAfterTheirDay(tx, owner),
      findWrittenMonths(tx, owner),
      findInteractions(tx, owner),
      findHemisphere(tx, owner),
    ]);

  const stats: Partial<Record<RewardStat, number>> = { ...writing, reframesComplete, backfills };
  for (const month of writtenMonths) {
    const seasonStat = `season:${seasonOfMonth(month, hemisphere)}` as const;
    stats[seasonStat] = (stats[seasonStat] ?? 0) + 1;
  }
  for (const interaction of interactions) {
    stats[`interaction:${interaction.kind as InteractionKind}`] = interaction.count;
  }
  return stats;
}

export async function checkRewards(owner: Owner, tx: DbExecutor = getDb()): Promise<StickerSlug[]> {
  const met = metRules(await collectRewardStats(tx, owner));
  if (met.length === 0) return [];
  const added = await tx
    .insert(stickerUnlocks)
    .values(met.map((r) => ({ userId: owner.id, stickerSlug: r.sticker, reason: r.id })))
    .onConflictDoNothing()
    .returning({ slug: stickerUnlocks.stickerSlug });
  return added.map((a) => a.slug).filter(isStickerSlug);
}

const ruleBySticker = new Map(REWARD_RULES.map((rule) => [rule.sticker, rule]));

export async function getRewards(owner: Owner): Promise<RewardsView> {
  const db = getDb();
  await checkRewards(owner, db);
  const unlocks = await db
    .select({ slug: stickerUnlocks.stickerSlug, seenAt: stickerUnlocks.seenAt })
    .from(stickerUnlocks)
    .where(eq(stickerUnlocks.userId, owner.id));
  const unlocked = new Set<string>([...STARTER_STICKERS, ...unlocks.map(({ slug }) => slug)]);
  const uncelebrated = unlocks.filter(({ seenAt }) => seenAt === null).map(({ slug }) => slug);

  return {
    unlocked: STICKER_SLUGS.filter((slug) => unlocked.has(slug)),
    locked: STICKER_SLUGS.filter((slug) => !unlocked.has(slug)).map((slug) => ({
      slug,
      hint: ruleBySticker.get(slug)?.hint ?? 'Keep journalling to meet this friend',
    })),
    fresh: uncelebrated.filter(isStickerSlug).map((slug) => ({
      slug,
      note: ruleBySticker.get(slug)?.note ?? 'A new friend!',
    })),
  };
}

export async function markRewardsSeen(owner: Owner, slugs: string[]): Promise<void> {
  const known = slugs.filter(isStickerSlug);
  if (known.length === 0) return;
  await getDb()
    .update(stickerUnlocks)
    .set({ seenAt: new Date() })
    .where(
      and(
        eq(stickerUnlocks.userId, owner.id),
        inArray(stickerUnlocks.stickerSlug, known),
        isNull(stickerUnlocks.seenAt),
      ),
    );
}

async function hasUnlockRecord(tx: DbExecutor, owner: Owner, slug: StickerSlug): Promise<boolean> {
  const rows = await tx
    .select({ slug: stickerUnlocks.stickerSlug })
    .from(stickerUnlocks)
    .where(and(eq(stickerUnlocks.userId, owner.id), eq(stickerUnlocks.stickerSlug, slug)))
    .limit(1);
  return rows.length > 0;
}

export async function isStickerUnlocked(
  owner: Owner,
  slug: StickerSlug,
  tx: DbExecutor = getDb(),
): Promise<boolean> {
  if (STARTER_STICKERS.includes(slug)) return true;
  if (await hasUnlockRecord(tx, owner, slug)) return true;
  await checkRewards(owner, tx);
  return hasUnlockRecord(tx, owner, slug);
}

export async function countInteraction(owner: Owner, kind: string): Promise<number> {
  if (!isInteractionKind(kind)) {
    throw new JournalError('invalid_input', 'Unknown interaction.');
  }
  const [row] = await getDb()
    .insert(interactionCounts)
    .values({ userId: owner.id, kind, count: 1 })
    .onConflictDoUpdate({
      target: [interactionCounts.userId, interactionCounts.kind],
      set: { count: sql`${interactionCounts.count} + 1` },
    })
    .returning({ count: interactionCounts.count });
  return row?.count ?? 1;
}
