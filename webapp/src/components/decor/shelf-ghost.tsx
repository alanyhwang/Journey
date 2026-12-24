import { createPortal } from 'react-dom';

import type { DecorationPick } from '@/lib/decor/items';

import { StickerImage, WashiStrip } from './decor-art';

export function ShelfGhost({
  pick,
  at,
}: {
  pick: DecorationPick;
  at: { x: number; y: number } | null;
}) {
  if (!at) return null;
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-1/2 rotate-[-6deg]"
      style={{ left: at.x, top: at.y, width: pick.kind === 'sticker' ? 72 : 160 }}
    >
      {pick.kind === 'sticker' ? (
        <StickerImage slug={pick.slug} />
      ) : (
        <WashiStrip slug={pick.slug} className="h-7 w-full" />
      )}
    </div>,
    document.body,
  );
}
