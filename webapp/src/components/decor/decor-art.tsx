import type { StickerSlug, WashiSlug } from '@journey/backend/shared';

import { PixelArt } from '@/components/ui/pixel-art';
import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { gridSize } from '@/lib/decor/art';

/*
 * How big things are on a page, in container-query units of the page width (cqw), so a
 * decoration keeps its size relative to the page at any window size.
 */

/** One sticker art pixel at scale 1. */
export const STICKER_PIXEL_CQW = 1.15;
/** Washi tape thickness. */
export const WASHI_THICKNESS_CQW = 6.5;

/** Sticker width in cqw (percent of the page width), at a given scale. */
export function stickerWidthCqw(slug: StickerSlug, scale: number): number {
  return gridSize(STICKER_ART[slug].grid).w * STICKER_PIXEL_CQW * scale;
}

/** Every colour of a sticker's art in one soft tone, without the white border. */
const silhouetteOf = (colors: Record<string, string>) =>
  Object.fromEntries(Object.keys(colors).map((k) => [k, k === '@' ? '' : '#CDBFA4']));

/**
 * A die-cut pixel sticker; it fills the width of its box. `silhouette`: a locked sticker,
 * drawn as its soft shape only.
 */
export function StickerImage({
  slug,
  className = '',
  silhouette = false,
}: {
  slug: StickerSlug;
  className?: string;
  silhouette?: boolean;
}) {
  const art = STICKER_ART[slug];
  return (
    <PixelArt
      grid={art.grid}
      colors={silhouette ? silhouetteOf(art.colors) : art.colors}
      scale={1}
      className={`block h-auto w-full drop-shadow-[2px_3px_0_rgb(58_42_30/0.28)] ${className}`}
    />
  );
}

/** Torn ends: a zigzag clip along both short edges of the tape. */
const TEETH = 5;
const TORN = (() => {
  const depth = '4px';
  const pts: string[] = [];
  for (let i = 0; i <= TEETH * 2; i++) {
    const y = `${(i / (TEETH * 2)) * 100}%`;
    pts.push(`${i % 2 ? depth : '0'} ${y}`);
  }
  for (let i = TEETH * 2; i >= 0; i--) {
    const y = `${(i / (TEETH * 2)) * 100}%`;
    pts.push(`${i % 2 ? `calc(100% - ${depth})` : '100%'} ${y}`);
  }
  return `polygon(${pts.join(', ')})`;
})();

/** A strip of washi tape: a repeating pixel pattern, a little see-through, torn at the ends. */
export function WashiStrip({
  slug,
  className = '',
  style,
}: {
  slug: WashiSlug;
  className?: string;
  style?: React.CSSProperties;
}) {
  const art = WASHI_ART[slug];
  return (
    <div
      className={`opacity-85 [image-rendering:pixelated] ${className}`}
      style={{
        backgroundImage: art.image,
        backgroundSize: 'auto 100%',
        backgroundRepeat: 'repeat-x',
        backgroundColor: art.swatch,
        clipPath: TORN,
        ...style,
      }}
    />
  );
}
