import Link from 'next/link';

import { PixelArt, SunIcon } from './pixel-art';

/** A strip of pixel grass with little flowers, under the wordmark. */
const GRASS = [
  '......p.............y..............p.........y........',
  '.....pcp...g.......ycy....g.......pcp..g....ycy...g...',
  '..g...p...ggg..g....y....ggg.g.....p..ggg....y...ggg..',
  '.ggg.gLg.gGGGgggg.gLg.ggGGGgggg.g.gLggGGGgg.gLg.gGGGg.',
  'gGGGgGLGgGGGGGGGGgGLGgGGGGGGGGGgGgGLGGGGGGGgGLGgGGGGGg',
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
];

/**
 * The Journey wordmark (ASSETS.md §1 "Logo"), pixel edition: chunky Pixelify lettering in
 * meadow green with a hard ink drop, a pixel sun, and a grass-and-flowers strip beneath.
 * Links home (today's page).
 */
export function Logo() {
  return (
    <Link href="/" data-sound="tick" className="group relative block w-fit px-2 pt-1">
      <span className="flex items-start gap-1">
        <span className="font-display text-5xl leading-none font-bold text-meadow [text-shadow:3px_3px_0_#3a2a1e]">
          Journey
        </span>
        <SunIcon scale={3} className="-mt-1 group-hover:-translate-y-0.5" />
      </span>
      <PixelArt
        grid={GRASS}
        scale={4}
        className="mt-1"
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
