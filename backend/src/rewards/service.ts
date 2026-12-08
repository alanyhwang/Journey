import { and, count, countDistinct, eq, inArray, isNull, sql } from 'drizzle-orm';

import { getDb, type Db } from '../db';
import {
  entries,
  interactionCounts,
  journalDays,
  reframeDetails,
  stickerUnlocks,
  users,
} from '../db/schema';
import { STICKER_SLUGS, STICKERS, type StickerSlug } from '../decorations/catalog';
import { JournalError } from '../journal/errors';
import type { Owner } from '../journal/service';
import {
  INTERACTIONS,
  metRules,
  REWARD_RULES,
  seasonOfMonth,
  STARTER_STICKERS,
  type InteractionKind,
  type RewardStat,
} from './rules';

/**
 * Sticker rewards (plan §3.8). Milestones are checked whenever the desk loads (and before a
 * locked sticker is refused), so anything earned — by writing, the jar or the meadow — shows
 * up on the next refresh with a little celebration.
 */

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;

export interface RewardsView {
  /** Every sticker that can be used, in catalog order. */
  unlocked: StickerSlug[];
  /** Locked stickers and how to meet them. */
  locked: { slug: StickerSlug; hint: string }[];
  /** Newly unlocked, not yet celebrated. */
  fresh: { slug: StickerSlug; note: string }[];
}

const isSticker = (s: string): s is StickerSlug => s in STICKERS;

/** The numbers the rules look at. */
async function rewardStats(tx: Executor, owner: Owner) {
  const mine = eq(journalDays.userId, owner.id);
  const [[totals], [complete], seasonRows, [backfills], interactions, [user]] = await Promise.all([
    tx
      .select({
        entries: count(entries.id),
        gratitude: sql<number>`count(*) filter (where ${entries.type} = 'gratitude')`,
        days: countDistinct(journalDays.id),
      })
      .from(entries)
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .where(mine),
    tx
      .select({ n: count() })
      .from(reframeDetails)
      .innerJoin(entries, eq(entries.id, reframeDetails.entryId))
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .where(and(mine, eq(reframeDetails.status, 'complete'))),
    tx
      .selectDistinct({ month: sql<number>`extract(month from ${journalDays.date})::int` })
      .from(journalDays)
      .innerJoin(entries, eq(entries.journalDayId, journalDays.id))
      .where(mine),
    // Written on a later day than the page it's filed under (in the owner's timezone).
    tx
      .select({ n: count() })
      .from(entries)
      .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
      .where(
        and(
          mine,
          sql`(${entries.createdAt} at time zone ${owner.timezone})::date > ${journalDays.date}`,
        ),
      ),
    tx
      .select({ kind: interactionCounts.kind, count: interactionCounts.count })
      .from(interactionCounts)
      .where(eq(interactionCounts.userId, owner.id)),
    tx.select({ hemisphere: users.hemisphere }).from(users).where(eq(users.id, owner.id)),
  ]);

  const stats: Partial<Record<RewardStat, number>> = {
    entries: Number(totals?.entries ?? 0),
    gratitude: Number(totals?.gratitude ?? 0),
    writtenDays: Number(totals?.days ?? 0),
    reframesComplete: Number(complete?.n ?? 0),
    backfills: Number(backfills?.n ?? 0),
  };
  for (const { month } of seasonRows) {
    const key = `season:${seasonOfMonth(Number(month), user?.hemisphere ?? 'northern')}` as const;
    stats[key] = (stats[key] ?? 0) + 1;
  }
  for (const row of interactions) stats[`interaction:${row.kind as InteractionKind}`] = row.count;
  return stats;
}

/** Unlocks any stickers whose milestones are now met. Returns the newly unlocked slugs. */
export async function checkRewards(owner: Owner, tx: Executor = getDb()): Promise<StickerSlug[]> {
  const met = metRules(await rewardStats(tx, owner));
  if (met.length === 0) return [];
  const added = await tx
    .insert(stickerUnlocks)
    .values(met.map((r) => ({ userId: owner.id, stickerSlug: r.sticker, reason: r.id })))
    .onConflictDoNothing()
    .returning({ slug: stickerUnlocks.stickerSlug });
  return added.map((a) => a.slug).filter(isSticker);
}

/** What's in the drawer, what's still to find, and what's new — after checking milestones. */
export async function getRewards(owner: Owner): Promise<RewardsView> {
  const db = getDb();
  await checkRewards(owner, db);
  const rows = await db
    .select({ slug: stickerUnlocks.stickerSlug, seenAt: stickerUnlocks.seenAt })
    .from(stickerUnlocks)
    .where(eq(stickerUnlocks.userId, owner.id));
  const have = new Set<string>([...STARTER_STICKERS, ...rows.map((r) => r.slug)]);
  const ruleFor = new Map(REWARD_RULES.map((r) => [r.sticker, r]));
  return {
    unlocked: STICKER_SLUGS.filter((s) => have.has(s)),
    locked: STICKER_SLUGS.filter((s) => !have.has(s)).map((slug) => ({
      slug,
      hint: ruleFor.get(slug)?.hint ?? 'Keep journalling to meet this friend',
    })),
    fresh: rows
      .filter((r) => r.seenAt === null && isSticker(r.slug))
      .map((r) => ({
        slug: r.slug as StickerSlug,
        note: ruleFor.get(r.slug as StickerSlug)?.note ?? 'A new friend!',
      })),
  };
}

/** The celebration was shown: don't show it again. */
export async function markRewardsSeen(owner: Owner, slugs: string[]): Promise<void> {
  const known = slugs.filter(isSticker);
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

/** Can this sticker be stuck on a page? (Checks milestones first, in case one was just met.) */
export async function isStickerUnlocked(
  owner: Owner,
  slug: StickerSlug,
  tx: Executor = getDb(),
): Promise<boolean> {
  if (STARTER_STICKERS.includes(slug)) return true;
  const has = async () =>
    (
      await tx
        .select({ slug: stickerUnlocks.stickerSlug })
        .from(stickerUnlocks)
        .where(and(eq(stickerUnlocks.userId, owner.id), eq(stickerUnlocks.stickerSlug, slug)))
        .limit(1)
    ).length > 0;
  if (await has()) return true;
  await checkRewards(owner, tx);
  return has();
}

/** Counts one meadow (or jar) interaction toward sticker milestones. */
export async function countInteraction(owner: Owner, kind: string): Promise<number> {
  if (!(INTERACTIONS as readonly string[]).includes(kind)) {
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
