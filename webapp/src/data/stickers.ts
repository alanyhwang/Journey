import { STICKERS, type StickerCategory, type StickerSlug } from '@journey/backend/shared';

import { dieCut, plot, type Grid } from '@/lib/decor/art';
import { JAR, JAR_COLORS } from '@/lib/pixel/props';
import { spriteGrid } from '@/lib/pixel/sprites';

/**
 * The sticker library (plan §3.5): the meadow's own animals and a few bits of nature, as
 * original pixel art with a white die-cut border. Each sticker is a character grid plus
 * colours for its letters; the animals reuse the scene's sprite shapes, recoloured.
 */

export interface StickerArt {
  label: string;
  category: StickerCategory;
  /** The art with its die-cut border already added. */
  grid: string[];
  colors: Record<string, string>;
}

const INK = '#3A2A1E';
const EYE = '#20160F';
const WHITE = '#FFFFFF';
const CREAM = '#FFF8EC';

const BASE = { k: INK, e: EYE, '@': WHITE };

const CAT: Grid = spriteGrid('cat');
const CAT_TABBY: Grid = [
  '.k.......k..',
  'kak.....kak.',
  'kaakkkkkaak.',
  'kaadadadaak.',
  'kaeaaaaaeak.',
  'kaaaacaaaak.',
  '.kaabbbaak..',
  '..kabbbak.kk',
  '.kdabbbadkdk',
  '.kadbbbdaakk',
  '.kaaaaaaak..',
  '..kkk.kkk...',
];
const CAT_CALICO: Grid = [
  '.k.......k..',
  'kdk.....kxk.',
  'kddkkkkkxxk.',
  'kddaaaaaxxk.',
  'kdeaaaaaeak.',
  'kaaaacaaaak.',
  '.kaaaaaaak..',
  '..kaaaaak.kk',
  '.kddaaaaxkdk',
  '.kddaaaxxakk',
  '.kaaaaxxak..',
  '..kkk.kkk...',
];
const DACHSHUND: Grid = [
  '.kkk.............',
  'kaaak............',
  'kaeaak..........k',
  'caaaaakkkkkkkkkak',
  '.kkdaaaaaaaaaaak.',
  '..kdaaaaaaaaaaak.',
  '...kbbbbbbbbbbk..',
  '...kak.....kak...',
  '...kk......kk....',
];
const OWL: Grid = [
  'kk.......kk',
  'kak.....kak',
  'kaakkkkkaak',
  'kwwwkakwwwk',
  'kwewkakwewk',
  'kwwwkckwwwk',
  'kaabbcbbaak',
  'kabbbbbbbak',
  'kabdbdbdbak',
  '.kabbbbbak.',
  '..kckkck...',
];
const SUN: Grid = [
  '.....o.....',
  '.o...o...o.',
  '..o.....o..',
  '....kkk....',
  '...kwyyk...',
  'oo.kyyyk.oo',
  '...kyyyk...',
  '....kkk....',
  '..o.....o..',
  '.o...o...o.',
  '.....o.....',
];
const CLOUD: Grid = [
  '....kkkk.....',
  '..kkwwwwk....',
  '.kwwwwwwwkk..',
  '.kwwwwwwwwwk.',
  'kwwwwwwwwwwwk',
  'kwwwwwwwwwwbk',
  '.kbbwwwwwbbk.',
  '..kkkkkkkkk..',
];
const RAINBOW = plot(21, 11, (x, y) => {
  const r = Math.hypot(x + 0.5 - 10.5, y + 0.5 - 11);
  const band = Math.floor(10.5 - r);
  if (r > 10.5 || r < 3.5) return '.';
  if (y === 10) return 'k';
  return ['k', 'r', 'o', 'y', 'g', 'b', 'k'][band] ?? '.';
});
const TULIP: Grid = [
  '..k...k..',
  '.krk.krk.',
  '.krrkrrk.',
  '.krrrrrk.',
  '.kprrrrk.',
  '..krrrk..',
  '...kgk...',
  'kk.kgk.kk',
  'kgk.g.kgk',
  '.kgkgkgk.',
  '..kgggk..',
  '...kkk...',
];
const DAISY: Grid = [
  '...kk.kk...',
  '..kwwkwwk..',
  '.kkwwkwwkk.',
  'kwwkkkkkwwk',
  'kwwkyyykwwk',
  '.kkkyoykkk.',
  'kwwkyyykwwk',
  'kwwkkkkkwwk',
  '.kkwwkwwkk.',
  '..kwwkwwk..',
  '...kk.kk...',
];
const LEAF: Grid = [
  '.....kkkk',
  '...kkgggk',
  '..kgggglk',
  '.kggglggk',
  '.kgglggk.',
  'kgglggk..',
  'kglggk...',
  'klkkk....',
  'k........',
];
const MUSHROOM: Grid = [
  '...kkkkk...',
  '.kkrrwrrkk.',
  'krrrrrrrwrk',
  'krwwrrrrrrk',
  'krwwrrrwwrk',
  'kkkkkkkkkkk',
  '...kcccck..',
  '...kcccck..',
  '..kccccck..',
  '..kkkkkkk..',
];
const ACORN: Grid = [
  '....k....',
  '...kk....',
  '.kkkkkkk.',
  'kbbbbbbbk',
  'kbdbdbdbk',
  'kkkkkkkkk',
  '.kaaaaak.',
  '.kalaaak.',
  '..kaaak..',
  '...kak...',
  '....k....',
];
const HEART: Grid = [
  '.kkk...kkk.',
  'kwrrk.krrrk',
  'krwrrkrrrrk',
  'krrrrrrrrrk',
  '.krrrrrrrk.',
  '..krrrrrk..',
  '...krrrk...',
  '....krk....',
  '.....k.....',
];
const STAR: Grid = [
  '.....k.....',
  '....kyk....',
  '....kyk....',
  'kkkkyyykkkk',
  'kyywyyyyyyk',
  '.kyyyyyyyk.',
  '..kyyyyyk..',
  '..kyyyyyk..',
  '.kyyykyyyk.',
  '.kyykkkyyk.',
  'kyyk...kyyk',
  'kkk.....kkk',
];
const SNOWFLAKE: Grid = [
  '.....b.....',
  '...b.b.b...',
  '....bbb....',
  '.b...b...b.',
  '..b..b..b..',
  'bbbbbbbbbbb',
  '..b..b..b..',
  '.b...b...b.',
  '....bbb....',
  '...b.b.b...',
  '.....b.....',
];

function art(
  label: string,
  grid: Grid,
  colors: Record<string, string>,
): Omit<StickerArt, 'category'> {
  return { label, grid: dieCut(grid), colors: { ...BASE, ...colors } };
}

const ART: Record<StickerSlug, Omit<StickerArt, 'category'>> = {
  'cat-orange': art('Orange cat', CAT, { a: '#F0A04B', b: '#FCE3C4', c: '#E7837E' }),
  'cat-tabby': art('Tabby cat', CAT_TABBY, {
    a: '#B7A48C',
    b: '#EFE5D6',
    c: '#E7837E',
    d: '#6F5D4B',
  }),
  'cat-siamese': art('Siamese cat', CAT, { a: '#F4E8D4', b: CREAM, c: '#3B2A22', e: '#3D7FC4' }),
  'cat-black': art('Black cat', CAT, { a: '#3B3542', b: '#5A5263', c: '#F4B6C2', e: '#F6C744' }),
  'cat-calico': art('Calico cat', CAT_CALICO, {
    a: CREAM,
    b: CREAM,
    c: '#E7837E',
    d: '#E39B4F',
    x: '#3B3542',
  }),
  'cat-tuxedo': art('Tuxedo cat', CAT, { a: '#2F2A35', b: WHITE, c: '#F4B6C2', e: '#8CC152' }),
  'cat-loaf': art('Sleepy loaf cat', spriteGrid('catNap'), {
    a: '#B8B2C8',
    b: '#E6E2EE',
    c: '#E7837E',
  }),
  'dog-shiba': art('Shiba', spriteGrid('dog'), { a: '#E39B4F', b: CREAM, c: '#F07F86' }),
  'dog-corgi': art('Corgi', spriteGrid('dog'), { a: '#D9823B', b: WHITE, c: '#F07F86' }),
  'dog-golden': art('Golden retriever', spriteGrid('dog'), {
    a: '#E8B865',
    b: '#F6DCA0',
    c: '#F07F86',
  }),
  'dog-dachshund': art('Dachshund', DACHSHUND, {
    a: '#8A4B2A',
    b: '#B06A3F',
    c: '#3A2A1E',
    d: '#6B3820',
  }),
  bunny: art('Bunny', spriteGrid('bunny'), {
    a: '#F7F2EA',
    b: WHITE,
    c: '#F4B6C2',
    w: WHITE,
  }),
  squirrel: art('Squirrel', spriteGrid('squirrel'), { a: '#C7743A', b: '#F6DDBF', c: INK }),
  deer: art('Deer', spriteGrid('fawn'), { a: '#C98A55', b: CREAM, c: INK }),
  hedgehog: art('Hedgehog', spriteGrid('hedgehog'), { d: '#8A6A4F', b: '#F2DEC2', c: INK }),
  fox: art('Fox', CAT, { a: '#F07F3C', b: CREAM, c: INK }),
  owl: art('Owl', OWL, {
    a: '#8A6A4F',
    b: '#E8D5B5',
    c: '#F6C744',
    d: '#B89C7C',
    w: CREAM,
  }),
  bird: art('Bird', spriteGrid('bird'), { a: '#A86B3C', b: '#F08A5D', c: '#F6C744' }),
  frog: art('Frog', spriteGrid('frog'), { a: '#8CC152', b: '#6FAE5B', w: WHITE }),
  sun: art('Sun', SUN, { y: '#F6C744', o: '#E0A82E', w: '#FFF4C2' }),
  cloud: art('Cloud', CLOUD, { w: WHITE, b: '#C9D6E0' }),
  rainbow: art('Rainbow', RAINBOW, {
    r: '#E5726E',
    o: '#F0A04B',
    y: '#F6D55C',
    g: '#8CC152',
    b: '#6FA0C8',
  }),
  tulip: art('Tulip', TULIP, { r: '#E5726E', p: '#F4B6C2', g: '#6FAE5B' }),
  daisy: art('Daisy', DAISY, { w: WHITE, y: '#F6C744', o: '#E0A82E' }),
  leaf: art('Leaf', LEAF, { g: '#6FAE5B', l: '#A9D47F' }),
  mushroom: art('Mushroom', MUSHROOM, { r: '#D9534F', w: WHITE, c: '#F2DEC2' }),
  acorn: art('Acorn', ACORN, { a: '#C7843A', b: '#7A5232', d: '#5C3B22', l: '#E4A866' }),
  heart: art('Heart', HEART, { r: '#E5726E', w: '#F9C6C4' }),
  star: art('Star', STAR, { y: '#F6C744', w: '#FFF4C2' }),
  snowflake: art('Snowflake', SNOWFLAKE, { b: '#6FA0C8' }),
  'firefly-jar': art('Firefly jar', JAR, JAR_COLORS),
};

/** Every sticker, in drawer order. */
export const STICKER_ART: Record<StickerSlug, StickerArt> = Object.fromEntries(
  Object.entries(ART).map(([slug, a]) => [slug, { ...a, category: STICKERS[slug as StickerSlug] }]),
) as Record<StickerSlug, StickerArt>;

export const CATEGORY_LABELS: Record<StickerCategory, string> = {
  cats: 'Cats',
  dogs: 'Dogs',
  woodland: 'Woodland',
  nature: 'Nature',
};
