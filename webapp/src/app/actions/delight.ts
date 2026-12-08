'use server';

import {
  checkRewards,
  countInteraction,
  getCurrentUser,
  markRewardsSeen,
  openSunshineJar,
  type SunshineNote,
} from '@journey/backend';
import { refresh } from 'next/cache';

/*
 * Server actions for the delight features (plan §3.7–3.8, §4.3). Rewards are checked when the
 * desk loads, so an action only refreshes the page when it actually unlocked something.
 */

/** Counts a meadow interaction (petting, fetch…) toward sticker milestones. */
export async function countInteractionAction(kind: string): Promise<{ ok: boolean }> {
  try {
    const user = await getCurrentUser();
    await countInteraction(user, kind);
    if ((await checkRewards(user)).length > 0) refresh();
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}

/** The "a new friend wandered in" note was shown. */
export async function markRewardsSeenAction(slugs: string[]): Promise<void> {
  const user = await getCurrentUser();
  await markRewardsSeen(user, slugs);
}

export async function openSunshineJarAction(): Promise<
  { ok: true; note: SunshineNote | null } | { ok: false; error: string }
> {
  try {
    const user = await getCurrentUser();
    const note = await openSunshineJar(user);
    if ((await checkRewards(user)).length > 0) refresh();
    return { ok: true, note };
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'The jar lid is stuck — please try again.' };
  }
}
