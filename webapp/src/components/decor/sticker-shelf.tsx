import {
  STICKER_CATEGORIES,
  STICKER_SLUGS,
  type StickerCategory,
  type StickerSlug,
} from '@journey/backend/shared';
import { useState } from 'react';

import { useRewards } from '@/components/delight/rewards';
import { CATEGORY_LABELS, STICKER_ART } from '@/data/stickers';

import { StickerImage } from './decor-art';
import { PlacementHint } from './placement-hint';
import { ShelfGhost } from './shelf-ghost';
import { useShelfPick } from './use-shelf-pick';

export function StickerShelf() {
  const [category, setCategory] = useState<StickerCategory>('cats');
  const [hint, setHint] = useState<string | null>(null);
  const { isUnlocked } = useRewards();
  const slugs = STICKER_SLUGS.filter((s) => STICKER_ART[s].category === category);
  const found = STICKER_SLUGS.filter(isUnlocked).length;
  return (
    <div className="flex flex-col gap-3">
      <p className="font-display text-xs tracking-[0.1em] text-ink-soft uppercase">
        {found} of {STICKER_SLUGS.length} friends found
      </p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Sticker kind">
        {STICKER_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={category === c}
            data-sound="tick"
            onClick={() => {
              setCategory(c);
              setHint(null);
            }}
            className="px-frame px-frame-sm px-btn m-1 px-2 py-0.5 font-display text-xs font-bold aria-checked:bg-leaf-shadow"
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-4 gap-1.5">
        {slugs.map((slug) => (
          <li key={slug}>
            {isUnlocked(slug) ? (
              <ShelfSticker slug={slug} />
            ) : (
              <LockedSticker slug={slug} onAsk={setHint} />
            )}
          </li>
        ))}
      </ul>
      {hint ? (
        <p role="status" className="font-hand text-lg leading-tight text-[#6b4f8f]">
          🔒 {hint}
        </p>
      ) : null}
      <PlacementHint />
    </div>
  );
}

function LockedSticker({ slug, onAsk }: { slug: StickerSlug; onAsk: (hint: string) => void }) {
  const { hintFor } = useRewards();
  const hint = hintFor(slug) ?? 'Keep journalling to meet this friend';
  return (
    <button
      type="button"
      data-sound="tick"
      data-locked-sticker={slug}
      aria-label={`Locked sticker. ${hint}`}
      title={hint}
      onClick={() => onAsk(hint)}
      className="flex aspect-square w-full cursor-help items-center justify-center p-1 hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow"
    >
      <StickerImage slug={slug} silhouette className="max-h-full" />
    </button>
  );
}

function ShelfSticker({ slug }: { slug: StickerSlug }) {
  const pick = { kind: 'sticker', slug } as const;
  const { pickProps, ghostAt } = useShelfPick(pick);
  const label = STICKER_ART[slug].label;
  return (
    <>
      <button
        type="button"
        data-shelf-sticker={slug}
        aria-label={`Add ${label} sticker`}
        title={label}
        {...pickProps}
        className="flex aspect-square w-full cursor-grab touch-none items-center justify-center p-1 hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow active:cursor-grabbing"
      >
        <StickerImage slug={slug} className="max-h-full" />
      </button>
      <ShelfGhost pick={pick} at={ghostAt} />
    </>
  );
}
