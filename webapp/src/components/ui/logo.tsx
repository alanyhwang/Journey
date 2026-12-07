import Link from 'next/link';

import { PixelArt, SunIcon } from './pixel-art';

/** A strip of pixel grass with little flowers, under the wordmark (54-column tile). */
const GRASS_TILE = [
  '......p.............y..............p.........y........',
  '.....pcp...g.......ycy....g.......pcp..g....ycy...g...',
  '..g...p...ggg..g....y....ggg.g.....p..ggg....y...ggg..',
  '.ggg.gLg.gGGGgggg.gLg.ggGGGgggg.g.gLggGGGgg.gLg.gGGGg.',
  'gGGGgGLGgGGGGGGGGgGLGgGGGGGGGGGgGgGLGGGGGGGgGLGgGGGGGg',
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
];
/** 72 columns × 4 px = 288 px: as wide as the calendar below it. */
const GRASS = GRASS_TILE.map((row) => row + row.slice(0, 18));

/**
 * The Journey wordmark (ASSETS.md §1 "Logo"), pixel edition: chunky Pixelify lettering in
 * meadow green with a hard ink drop, a pixel sun, and a grass-and-flowers strip beneath —
 * centred over the sidebar calendar and as wide as it, the grass sitting right on the
 * calendar's top edge. Links home (today's page).
 */
export function Logo() {
  return (
    <Link
      href="/"
      data-sound="tick"
      className="group relative z-10 mx-auto -mb-3 flex w-fit flex-col items-center pt-1"
    >
      {/* The word is centred over the calendar; the sun sits off its top-right corner. */}
      <span className="relative">
        <span className="font-display text-[64px] leading-none font-bold text-meadow [text-shadow:4px_4px_0_#3a2a1e]">
          Journey
        </span>
        <SunIcon scale={3} className="absolute -top-2 -right-9 group-hover:-translate-y-0.5" />
      </span>
      <PixelArt
        grid={GRASS}
        scale={4}
        className="mt-1 block"
        colors={{
          g: '#6FAE5B',
          G: '#3F7D3A',
          L: '#8CC152',
          p: '#E58C8A',
          y: '#F6C744',
          c: '#FFF4C2',
        }}
      />
    </Link>
  );
}
