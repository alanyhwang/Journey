import type { RewardsView } from '@journey/backend/shared';
import { useEffect, useState } from 'react';

import { markRewardsSeenAction } from '@/app/actions/delight';
import { usePreferences } from '@/components/providers/preferences-provider';

export function useNewFriends(fresh: RewardsView['fresh']) {
  const { play } = usePreferences();
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());
  const friends = fresh.filter((f) => !dismissed.has(f.slug));
  const arrivals = friends.map((f) => f.slug).join();

  useEffect(() => {
    if (arrivals) play('pop');
  }, [arrivals, play]);

  const dismiss = () => {
    const slugs = friends.map((f) => f.slug);
    setDismissed((current) => new Set([...current, ...slugs]));
    void markRewardsSeenAction(slugs);
  };

  return { friends, dismiss };
}
