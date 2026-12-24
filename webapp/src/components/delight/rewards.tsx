'use client';

import type { RewardsView, StickerSlug } from '@journey/backend/shared';
import { createContext, useContext, useMemo } from 'react';

import { Celebration } from './celebration';
import { useNewFriends } from './use-new-friends';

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
  const { friends, dismiss } = useNewFriends(rewards.fresh);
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
      <Celebration friends={friends} onDismiss={dismiss} />
    </RewardsContext.Provider>
  );
}
