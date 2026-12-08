import type { StickerSlug } from '../decorations/catalog';

/**
 * Sticker rewards (plan §3.8): gentle, never-revoked milestones, as data so they're easy to
 * tune. Each rule unlocks one sticker once a stat reaches `atLeast`. Client-safe.
 */

/** Meadow and jar interactions that are counted (plan §4.3). */
export const INTERACTIONS = [
  'pet_cat',
  'throw_ball',
  'feed_squirrel',
  'feed_bunny',
  'feather',
  'bird_seed',
  'shake_tree',
  'sunshine_jar',
] as const;
export type InteractionKind = (typeof INTERACTIONS)[number];

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/** What the rules can look at. */
export type RewardStat =
  | 'entries'
  | 'gratitude'
  | 'reframesComplete'
  | 'writtenDays'
  | 'backfills'
  | `season:${Season}`
  | `interaction:${InteractionKind}`;

export interface RewardRule {
  id: string;
  sticker: StickerSlug;
  when: { stat: RewardStat; atLeast: number };
  /** Shown under the locked sticker's silhouette in the drawer. */
  hint: string;
  /** Shown when it unlocks. */
  note: string;
}

/** In the drawer from the very start. */
export const STARTER_STICKERS: readonly StickerSlug[] = [
  'cat-tabby',
  'dog-shiba',
  'bird',
  'sun',
  'cloud',
  'rainbow',
  'tulip',
  'daisy',
  'leaf',
  'mushroom',
  'heart',
  'star',
];

export const REWARD_RULES: readonly RewardRule[] = [
  {
    id: 'first-entry',
    sticker: 'cat-orange',
    when: { stat: 'entries', atLeast: 1 },
    hint: 'Write your first entry to meet this friend',
    note: 'Your very first entry!',
  },
  {
    id: 'first-reframe',
    sticker: 'hedgehog',
    when: { stat: 'reframesComplete', atLeast: 1 },
    hint: 'Finish your first reframe to meet this brave friend',
    note: 'Your first reframe. That took courage.',
  },
  {
    id: 'five-reframes',
    sticker: 'cat-siamese',
    when: { stat: 'reframesComplete', atLeast: 5 },
    hint: 'Finish 5 reframes',
    note: 'Five kinder ways of seeing things.',
  },
  {
    id: 'ten-gratitudes',
    sticker: 'dog-corgi',
    when: { stat: 'gratitude', atLeast: 10 },
    hint: 'Write 10 gratitude entries',
    note: 'Ten things to be glad about!',
  },
  {
    id: 'thirty-gratitudes',
    sticker: 'dog-golden',
    when: { stat: 'gratitude', atLeast: 30 },
    hint: 'Write 30 gratitude entries',
    note: 'Thirty little lights.',
  },
  {
    id: 'fifty-entries',
    sticker: 'cat-black',
    when: { stat: 'entries', atLeast: 50 },
    hint: 'Write 50 entries',
    note: 'Fifty entries in your journal.',
  },
  {
    id: 'spring-entry',
    sticker: 'bunny',
    when: { stat: 'season:spring', atLeast: 1 },
    hint: 'Write on a spring day',
    note: 'Your first spring page.',
  },
  {
    id: 'summer-entry',
    sticker: 'frog',
    when: { stat: 'season:summer', atLeast: 1 },
    hint: 'Write on a summer day',
    note: 'Your first summer page.',
  },
  {
    id: 'autumn-entry',
    sticker: 'squirrel',
    when: { stat: 'season:autumn', atLeast: 1 },
    hint: 'Write on an autumn day',
    note: 'Your first autumn page.',
  },
  {
    id: 'winter-entry',
    sticker: 'fox',
    when: { stat: 'season:winter', atLeast: 1 },
    hint: 'Write on a winter day',
    note: 'Your first winter page.',
  },
  {
    id: 'backfill',
    sticker: 'owl',
    when: { stat: 'backfills', atLeast: 1 },
    hint: 'Write about a day that’s already passed',
    note: 'Never too late to remember a good day.',
  },
  {
    id: 'garden-25',
    sticker: 'deer',
    when: { stat: 'writtenDays', atLeast: 25 },
    hint: 'Grow 25 flowers in your mood garden',
    note: 'Twenty-five flowers in your garden!',
  },
  {
    id: 'garden-50',
    sticker: 'cat-calico',
    when: { stat: 'writtenDays', atLeast: 50 },
    hint: 'Grow 50 flowers in your mood garden',
    note: 'Fifty flowers. What a garden.',
  },
  {
    id: 'sunshine-jar',
    sticker: 'firefly-jar',
    when: { stat: 'interaction:sunshine_jar', atLeast: 1 },
    hint: 'Open the sunshine jar',
    note: 'A little sunshine from your past self.',
  },
  {
    id: 'pet-cat',
    sticker: 'cat-loaf',
    when: { stat: 'interaction:pet_cat', atLeast: 10 },
    hint: 'Pet a meadow cat 10 times',
    note: 'So many pets, the cat fell asleep.',
  },
  {
    id: 'throw-ball',
    sticker: 'dog-dachshund',
    when: { stat: 'interaction:throw_ball', atLeast: 5 },
    hint: 'Throw the ball for a meadow friend 5 times',
    note: 'Fetch champion!',
  },
  {
    id: 'feed-squirrel',
    sticker: 'acorn',
    when: { stat: 'interaction:feed_squirrel', atLeast: 3 },
    hint: 'Give the squirrel 3 acorns',
    note: 'The squirrel saved you one.',
  },
  {
    id: 'feather',
    sticker: 'cat-tuxedo',
    when: { stat: 'interaction:feather', atLeast: 5 },
    hint: 'Play with the feather wand 5 times',
    note: 'Pounce!',
  },
  {
    id: 'shake-tree',
    sticker: 'snowflake',
    when: { stat: 'interaction:shake_tree', atLeast: 5 },
    hint: 'Shake the big tree 5 times',
    note: 'Whoosh! Something fell out of the tree.',
  },
];

/** Meteorological season of a month (1–12), flipped for the southern hemisphere. */
export function seasonOfMonth(month: number, hemisphere: 'northern' | 'southern'): Season {
  const m = hemisphere === 'southern' ? ((month + 5) % 12) + 1 : month;
  if (m === 12 || m <= 2) return 'winter';
  if (m <= 5) return 'spring';
  if (m <= 8) return 'summer';
  return 'autumn';
}

/** Which rules are met by these stats. */
export function metRules(stats: Partial<Record<RewardStat, number>>): RewardRule[] {
  return REWARD_RULES.filter((r) => (stats[r.when.stat] ?? 0) >= r.when.atLeast);
}
