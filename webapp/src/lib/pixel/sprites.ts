import { bayer, hexToRgb, type PixelBuffer, type Rgb } from './buffer';

/**
 * Pixel sprites for the meadow animals (plan §4.3), written as character grids:
 *   .  transparent   k  outline      a  main fur     b  belly / light fur
 *   c  accent (nose, inner ear, beak)  e  eye   w  white   d  dark fur / spines
 * Each animal picks colours for those letters, so one shape can be recoloured
 * (the Siamese and the fox are recoloured cats).
 */
export type SpriteName =
  'cat' | 'catNap' | 'dog' | 'bunny' | 'bird' | 'frog' | 'squirrel' | 'hedgehog' | 'fawn';

const SHAPES: Record<SpriteName, string[]> = {
  cat: [
    '.k.......k..',
    'kak.....kak.',
    'kaakkkkkaak.',
    'kaaaaaaaaak.',
    'kaeaaaaaeak.',
    'kaaaacaaaak.',
    '.kaabbbaak..',
    '..kabbbak.kk',
    '.kaabbbaakak',
    '.kaabbbaaakk',
    '.kaaaaaaak..',
    '..kkk.kkk...',
  ],
  catNap: [
    '..k.k.........',
    '.kakak........',
    'kaaaaakkkkkk..',
    'kakaakaaaaaak.',
    'kaacaaaaaaaaak',
    '.kaaaaaaaaaaak',
    '.kbbaaaaaaaakk',
    '..kkkkkkkkkkk.',
  ],
  dog: [
    'k.......k...',
    'kak....kak..',
    'kaak..kaak..',
    'kaaakkaaak..',
    'kaebbbbeak..',
    'kaabbbbaak..',
    '.kabbkbbak..',
    '..kbbcbk....',
    '.kaabbbaak..',
    'kaaabbbaaakk',
    'kaaaaaaaaak.',
    '.kk....kk...',
  ],
  bunny: [
    '.kak.kak...',
    '.kck.kck...',
    '.kck.kck...',
    '.kak.kak...',
    'kaaakaaak..',
    'kaeaaaeak..',
    'kaaacaaak..',
    '.kaaaaak...',
    'kaabbbaakk.',
    'kaabbbaakwk',
    'kaaaaaaakk.',
    '.kk...kk...',
  ],
  bird: [
    '..kkk....',
    '.kaaak...',
    'ckeaaak..',
    '.kbbaaakk',
    '.kbbbaaak',
    '..kbbaak.',
    '...kkkk..',
    '...k..k..',
  ],
  frog: [
    '.kk...kk...',
    'kwek.kwek..',
    'kaaakaaak..',
    'kaaaaaaaak.',
    'kaakkkkaak.',
    'kbaaaaaabk.',
    '.kaaaaaak..',
    'kk.kkkk.kk.',
  ],
  squirrel: [
    'kkk.........',
    'kaak..k.k...',
    'kaak.kakak..',
    'kaakkaaaaak.',
    'kaakaeaaeak.',
    'kaakaaacaak.',
    '.kaakabbak..',
    '.kaakabbak..',
    '..kakabbak..',
    '...kaaaaak..',
    '...kk..kk...',
  ],
  hedgehog: [
    '...k.k.k.k....',
    '..kdkdkdkdk...',
    '.kdddddddddk..',
    'kddddddddbbbk.',
    'kddddddddbebk.',
    'kddddddddbbbbc',
    '.kddddddddbbk.',
    '..kk.....kk...',
  ],
  fawn: [
    '..kk.........',
    '.kaak........',
    'kaeaak.......',
    'caaaak.......',
    '.kaaak.......',
    '..kaakkkkkk..',
    '..kaabaabaak.',
    '..kaaaaaaaakk',
    '..kaaaaaaaak.',
    '...kk...kk...',
    '...ka...ka...',
    '...kk...kk...',
  ],
};

export type SpriteColors = Partial<Record<'k' | 'a' | 'b' | 'c' | 'e' | 'w' | 'd', string>>;

export interface SpriteSize {
  w: number;
  h: number;
}

/** The character grid of a sprite (stickers reuse the meadow animals). */
export function spriteGrid(name: SpriteName): readonly string[] {
  return SHAPES[name];
}

export function spriteSize(name: SpriteName): SpriteSize {
  const rows = SHAPES[name];
  return { w: Math.max(...rows.map((r) => r.length)), h: rows.length };
}

const INK = '#3A2A1E';
const cache = new Map<string, Rgb>();
const rgb = (hex: string) => {
  let c = cache.get(hex);
  if (!c) {
    c = hexToRgb(hex);
    cache.set(hex, c);
  }
  return c;
};

/**
 * Draws a sprite with its feet at (x, bottom), horizontally centred on x.
 * `blink` closes the eyes for a frame; `flip` mirrors it; `presence` < 1 dithers it
 * see-through (animals dissolve in and out with their season).
 */
export function drawSprite(
  buf: PixelBuffer,
  name: SpriteName,
  colors: SpriteColors,
  x: number,
  bottom: number,
  {
    flip = false,
    blink = false,
    presence = 1,
  }: { flip?: boolean; blink?: boolean; presence?: number } = {},
): void {
  const rows = SHAPES[name];
  const { w, h } = spriteSize(name);
  const left = Math.round(x - w / 2);
  const top = Math.round(bottom - h);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      let ch = row[i] as string;
      if (ch === '.') continue;
      if (blink && ch === 'e') ch = 'k';
      const hex =
        ch === 'k'
          ? (colors.k ?? INK)
          : ch === 'e'
            ? (colors.e ?? '#20160F')
            : colors[ch as keyof SpriteColors];
      if (!hex) continue;
      const px = flip ? left + w - 1 - i : left + i;
      const py = top + j;
      if (presence < 1 && presence <= bayer(px, py)) continue;
      buf.set(px, py, rgb(hex));
    }
  });
}

// ── scene-mode objects ───────────────────────────────────────────────────────

/** Little wall calendar hanging by two strings from (x, y). */
export function drawHangingCalendar(buf: PixelBuffer, x: number, y: number, sway: number): void {
  const ink = rgb(INK);
  const paper = rgb('#FFFBF0');
  const band = rgb('#E58C8A');
  const cell = rgb('#CDBD9C');
  const ox = Math.round(x + sway);
  for (let i = 0; i < 6; i++) {
    buf.set(x - 2 + Math.round((sway * i) / 6) - Math.floor(i / 2), y + i, rgb('#8E5427'));
    buf.set(x + 2 + Math.round((sway * i) / 6) + Math.floor(i / 2), y + i, rgb('#8E5427'));
  }
  const top = y + 6;
  buf.rect(ox - 7, top, 15, 15, ink);
  buf.rect(ox - 6, top + 1, 13, 13, paper);
  buf.rect(ox - 6, top + 1, 13, 3, band);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) buf.rect(ox - 5 + c * 3, top + 6 + r * 3, 2, 2, cell);
  buf.set(ox + 4, top + 12, rgb('#F6C744'));
}

/** Gingham picnic blanket with the journal on it. */
export function drawBlanketAndBook(buf: PixelBuffer, x: number, y: number): void {
  const red = rgb('#E58C8A');
  const pale = rgb('#F7D6D4');
  const white = rgb('#FFFFFF');
  for (let j = 0; j < 12; j++) {
    for (let i = 0; i < 34; i++) {
      const px = x - 17 + i + Math.round(j * 0.4);
      const checker = ((i >> 2) + (j >> 2)) % 2;
      const stripe = (i >> 2) % 2 && (j >> 2) % 2;
      buf.set(px, y - 6 + j, stripe ? red : checker ? pale : white);
    }
  }
  const ink = rgb(INK);
  buf.rect(x - 7, y - 9, 14, 9, ink);
  buf.rect(x - 6, y - 8, 12, 7, rgb('#3F7D3A'));
  buf.rect(x - 5, y - 7, 10, 5, rgb('#6FAE5B'));
  buf.rect(x + 2, y - 9, 2, 12, rgb('#E58C8A'));
  buf.set(x - 2, y - 5, rgb('#F6C744'));
  buf.set(x - 3, y - 5, rgb('#F6C744'));
}
