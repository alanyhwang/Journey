/**
 * Decoration catalogs (plan §3.5–3.6), client-safe. The ids live here so the server can
 * reject unknown ones. The pixel art for each id lives in the webapp
 * (`webapp/src/data/stickers.ts`, `webapp/src/data/washi.ts`), typed so every id must have art.
 */

export const STICKER_CATEGORIES = ['cats', 'dogs', 'woodland', 'nature'] as const;
export type StickerCategory = (typeof STICKER_CATEGORIES)[number];

export const STICKERS = {
  'cat-orange': 'cats',
  'cat-tabby': 'cats',
  'cat-siamese': 'cats',
  'cat-black': 'cats',
  'cat-calico': 'cats',
  'cat-tuxedo': 'cats',
  'cat-loaf': 'cats',
  'dog-shiba': 'dogs',
  'dog-corgi': 'dogs',
  'dog-golden': 'dogs',
  'dog-dachshund': 'dogs',
  bunny: 'woodland',
  squirrel: 'woodland',
  deer: 'woodland',
  hedgehog: 'woodland',
  fox: 'woodland',
  owl: 'woodland',
  bird: 'woodland',
  frog: 'woodland',
  sun: 'nature',
  cloud: 'nature',
  rainbow: 'nature',
  tulip: 'nature',
  daisy: 'nature',
  leaf: 'nature',
  mushroom: 'nature',
  acorn: 'nature',
  heart: 'nature',
  star: 'nature',
  snowflake: 'nature',
  'firefly-jar': 'nature',
} as const satisfies Record<string, StickerCategory>;

export type StickerSlug = keyof typeof STICKERS;
export const STICKER_SLUGS = Object.keys(STICKERS) as [StickerSlug, ...StickerSlug[]];

export const WASHI_SLUGS = [
  'gingham',
  'polka',
  'stripes',
  'leaves',
  'blossoms',
  'hearts',
  'stars',
  'snow',
] as const;
export type WashiSlug = (typeof WASHI_SLUGS)[number];

/** Colour pencils for doodles (plan §3.6). */
export const PENCIL_COLORS = ['graphite', 'rose', 'sunshine', 'leaf', 'sky', 'lilac'] as const;
export type PencilColor = (typeof PENCIL_COLORS)[number];
export const PENCIL_SIZES = [1, 2] as const;
export type PencilSize = (typeof PENCIL_SIZES)[number];

/** Limits that keep one page's decorations reasonable. */
export const MAX_DECORATIONS_PER_DAY = 120;
export const MAX_DOODLE_STROKES = 400;
/** Coordinates (x and y each count) across all of a page's doodle strokes. */
export const MAX_DOODLE_COORDS = 60_000;
