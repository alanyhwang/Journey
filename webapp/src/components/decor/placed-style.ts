import type { CSSProperties } from 'react';

import type { PlacedDecoration } from '@/lib/decor/placement';

import { stickerWidthCqw, WASHI_THICKNESS_CQW } from './decor-art';

export function placedStyle(item: PlacedDecoration, z: number): CSSProperties {
  return {
    left: `${item.x}%`,
    top: `${item.y}%`,
    zIndex: z,
    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
    width: `${item.kind === 'sticker' ? stickerWidthCqw(item.slug, item.scale) : item.length}cqw`,
    height: item.kind === 'washi' ? `${WASHI_THICKNESS_CQW}cqw` : undefined,
  };
}
