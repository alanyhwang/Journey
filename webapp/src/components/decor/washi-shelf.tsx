import { WASHI_SLUGS, type WashiSlug } from '@journey/backend/shared';

import { WASHI_ART } from '@/data/washi';

import { WashiStrip } from './decor-art';
import { PlacementHint } from './placement-hint';
import { ShelfGhost } from './shelf-ghost';
import { useShelfPick } from './use-shelf-pick';

export function WashiShelf() {
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {WASHI_SLUGS.map((slug) => (
          <li key={slug}>
            <ShelfWashi slug={slug} />
          </li>
        ))}
      </ul>
      <PlacementHint />
    </div>
  );
}

function ShelfWashi({ slug }: { slug: WashiSlug }) {
  const pick = { kind: 'washi', slug } as const;
  const { pickProps, ghostAt } = useShelfPick(pick);
  const label = WASHI_ART[slug].label;
  return (
    <>
      <button
        type="button"
        data-shelf-washi={slug}
        aria-label={`Add ${label} washi tape`}
        {...pickProps}
        className="flex w-full cursor-grab touch-none items-center gap-3 p-1 text-left hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow active:cursor-grabbing"
      >
        <WashiStrip slug={slug} className="h-6 w-24 shrink-0" />
        <span className="font-hand text-xl leading-none">{label}</span>
      </button>
      <ShelfGhost pick={pick} at={ghostAt} />
    </>
  );
}
