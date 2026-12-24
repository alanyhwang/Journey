import type { StickerSlug, WashiSlug } from '@journey/backend/shared';

import { PixelArt } from '@/components/ui/pixel-art';
import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { DIE_CUT, gridSize } from '@/lib/decor/art';

const STICKER_PIXEL_CQW = 1.15;
export const WASHI_THICKNESS_CQW = 6.5;

export function stickerWidthCqw(slug: StickerSlug, scale: number): number {
  return gridSize(STICKER_ART[slug].grid).w * STICKER_PIXEL_CQW * scale;
}

const SILHOUETTE_COLOR = '#CDBFA4';

const silhouetteOf = (colors: Record<string, string>) =>
  Object.fromEntries(Object.keys(colors).map((k) => [k, k === DIE_CUT ? '' : SILHOUETTE_COLOR]));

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

const TORN_TEETH = 5;
const TORN_DEPTH = '4px';

function tornEnds(): string {
  const steps = Array.from({ length: TORN_TEETH * 2 + 1 }, (_, i) => ({
    y: `${(i / (TORN_TEETH * 2)) * 100}%`,
    isNotch: i % 2 === 1,
  }));
  const left = steps.map(({ y, isNotch }) => `${isNotch ? TORN_DEPTH : '0'} ${y}`);
  const right = steps
    .map(({ y, isNotch }) => `${isNotch ? `calc(100% - ${TORN_DEPTH})` : '100%'} ${y}`)
    .reverse();
  return `polygon(${[...left, ...right].join(', ')})`;
}

const TORN_ENDS = tornEnds();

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
        clipPath: TORN_ENDS,
        ...style,
      }}
    />
  );
}
