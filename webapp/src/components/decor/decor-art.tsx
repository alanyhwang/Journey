import type { StickerSlug, WashiSlug } from '@journey/backend/shared';

import { PixelArt } from '@/components/ui/pixel-art';
import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { gridSize } from '@/lib/decor/art';

export const STICKER_PIXEL_CQW = 1.15;
export const WASHI_THICKNESS_CQW = 6.5;

export function stickerWidthCqw(slug: StickerSlug, scale: number): number {
  return gridSize(STICKER_ART[slug].grid).w * STICKER_PIXEL_CQW * scale;
}

const silhouetteOf = (colors: Record<string, string>) =>
  Object.fromEntries(Object.keys(colors).map((k) => [k, k === '@' ? '' : '#CDBFA4']));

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
