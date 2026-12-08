import type { WashiSlug } from '@journey/backend/shared';

import { gridSvg, plot, svgUrl, type Grid } from '@/lib/decor/art';

/**
 * Washi tape patterns (plan §3.6): small pixel tiles, 10 pixels tall, repeated along the
 * tape. The tape itself is drawn semi-transparent with torn ends (see placed-washi.tsx).
 */

export interface WashiArt {
  label: string;
  /** CSS background-image for the repeating pattern. */
  image: string;
  /** Tile width ÷ height, so the pattern keeps its proportions at any tape thickness. */
  aspect: number;
  /** A solid colour for the swatch edge in the drawer. */
  swatch: string;
}

function washi(
  label: string,
  tile: Grid,
  colors: Record<string, string>,
  background: string,
): WashiArt {
  const w = Math.max(...tile.map((r) => r.length));
  return {
    label,
    image: svgUrl(gridSvg(tile, colors, background)),
    aspect: w / tile.length,
    swatch: background,
  };
}

export const WASHI_ART: Record<WashiSlug, WashiArt> = {
  gingham: washi(
    'Gingham',
    plot(10, 10, (x, y) => ['.', 'a', 'b'][Number(x < 5) + Number(y < 5)] as string),
    { a: '#F4B6C2', b: '#E58C9A' },
    '#FFF1F3',
  ),
  polka: washi(
    'Polka dots',
    [
      '..........',
      '.ww.......',
      '.ww.......',
      '..........',
      '..........',
      '......ww..',
      '......ww..',
      '..........',
      '..........',
      '..........',
    ],
    { w: '#FFFFFF' },
    '#8EC6E6',
  ),
  stripes: washi(
    'Stripes',
    plot(10, 10, (x, y) => ((x + y) % 10 < 4 ? 'a' : '.')),
    { a: '#F6C744' },
    '#FFF4C2',
  ),
  leaves: washi(
    'Leaves',
    [
      '..........',
      '.....gg...',
      '....ggl...',
      '...glg....',
      '...lg.....',
      '..l.......',
      '..........',
      '.......d..',
      '......dd..',
      '..........',
    ],
    { g: '#6FAE5B', l: '#3F7D3A', d: '#A9D47F' },
    '#E6F2D8',
  ),
  blossoms: washi(
    'Blossoms',
    [
      '..........',
      '..p.......',
      '.pyp......',
      '..p.......',
      '..........',
      '......p...',
      '.....pyp..',
      '......p...',
      '..........',
      '..........',
    ],
    { p: '#E58C9A', y: '#F6C744' },
    '#FDE7EC',
  ),
  hearts: washi(
    'Hearts',
    [
      '..........',
      '.rr.rr....',
      '.rrrrr....',
      '..rrr.....',
      '...r......',
      '..........',
      '.....rr.rr',
      '.....rrrrr',
      '......rrr.',
      '.......r..',
    ],
    { r: '#E5726E' },
    '#FFF4DC',
  ),
  stars: washi(
    'Starry night',
    [
      '..........',
      '...y......',
      '..yyy.....',
      '...y......',
      '..........',
      '.......w..',
      '..........',
      '.....y....',
      '....yyy...',
      '.....y....',
    ],
    { y: '#F6D55C', w: '#FFFFFF' },
    '#4A5688',
  ),
  snow: washi(
    'Snow',
    [
      '..........',
      '..w.......',
      '.www......',
      '..w.......',
      '..........',
      '......w...',
      '.....w.w..',
      '......w...',
      '..........',
      '..........',
    ],
    { w: '#FFFFFF' },
    '#BFD9EE',
  ),
};
