'use client';

import type { RewardsView, StickerSlug } from '@journey/backend/shared';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { markRewardsSeenAction } from '@/app/actions/delight';
import { StickerImage } from '@/components/decor/decor-art';
import { usePreferences } from '@/components/providers/preferences-provider';
import { STICKER_ART } from '@/data/stickers';

/**
 * Sticker rewards on the client (plan §3.8): which stickers are in the drawer, hints for the
 * locked ones, and a little celebration when a milestone unlocks a new friend.
 */

interface RewardsContextValue {
  isUnlocked: (slug: StickerSlug) => boolean;
  hintFor: (slug: StickerSlug) => string | null;
}

const RewardsContext = createContext<RewardsContextValue>({
  isUnlocked: () => true,
  hintFor: () => null,
});

export function useRewards(): RewardsContextValue {
  return useContext(RewardsContext);
}

export function RewardsProvider({
  rewards,
  children,
}: {
  rewards: RewardsView;
  children: React.ReactNode;
}) {
  const value = useMemo<RewardsContextValue>(() => {
    const unlocked = new Set(rewards.unlocked);
    const hints = new Map(rewards.locked.map((l) => [l.slug, l.hint]));
    return {
      isUnlocked: (slug) => unlocked.has(slug),
      hintFor: (slug) => hints.get(slug) ?? null,
    };
  }, [rewards]);

  return (
    <RewardsContext.Provider value={value}>
      {children}
      <Celebration fresh={rewards.fresh} />
    </RewardsContext.Provider>
  );
}

/** "A new friend wandered into your journal!" — once per unlock. */
function Celebration({ fresh }: { fresh: RewardsView['fresh'] }) {
  const { play } = usePreferences();
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());
  const shown = fresh.filter((f) => !dismissed.has(f.slug));
  const key = shown.map((f) => f.slug).join();

  useEffect(() => {
    if (key) play('pop');
  }, [key, play]);

  if (shown.length === 0) return null;

  const close = () => {
    setDismissed((d) => new Set([...d, ...shown.map((f) => f.slug)]));
    void markRewardsSeenAction(shown.map((f) => f.slug));
  };

  const many = shown.length > 1;
  const names = shown.map((f) => STICKER_ART[f.slug].label);
  const listed =
    names.length <= 3
      ? names.join(' · ')
      : `${names.slice(0, 3).join(' · ')} and ${names.length - 3} more`;
  // A compact strip in the sky above the journal (there's always room there), so it never
  // covers the page you're writing on.
  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="new-friend-title"
      className="reward-pop px-frame pointer-events-auto fixed top-3 left-[calc(340px+(100vw-364px)/2)] z-50 m-1 flex max-h-24 w-[min(600px,calc(100vw-380px))] -translate-x-1/2 items-center gap-3 bg-paper px-3 py-2"
    >
      <ul className="flex shrink-0 items-center gap-1" aria-hidden="true">
        {shown.slice(0, 3).map((f) => (
          <li key={f.slug} className="w-11 animate-[sticker-wiggle_900ms_steps(6)_2]">
            <StickerImage slug={f.slug} />
          </li>
        ))}
      </ul>
      <div className="min-w-0 flex-1">
        <h2
          id="new-friend-title"
          className="font-display text-base leading-tight font-bold text-meadow"
        >
          {many
            ? `${shown.length} new friends wandered into your journal!`
            : 'A new friend wandered into your journal!'}
        </h2>
        <p className="font-display text-sm leading-tight text-ink">{listed}</p>
        <p className="truncate font-hand text-lg leading-tight text-ink-soft">
          {many
            ? 'They’re waiting in the sticker drawer (Decorate).'
            : `${shown[0]!.note} It’s in the sticker drawer.`}
        </p>
      </div>
      <button
        type="button"
        data-sound="wood"
        onClick={close}
        className="px-frame px-frame-sm px-wood m-1 shrink-0 px-3 py-1 font-display text-sm font-bold"
      >
        Lovely!
      </button>
    </section>
  );
}
