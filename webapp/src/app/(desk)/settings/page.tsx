import { getAiStatus, getCrisisResources, getCurrentUser } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { SettingsView } from '@/components/settings/settings-view';

export const metadata: Metadata = { title: 'Settings · Journey' };

/** Settings (plan §3.13). Phase 5: the AI helper. Sound & motion live in the wind chime. */
export default async function SettingsPage() {
  await connection();
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null; // the desk layout explains a missing database

  const [status, resources] = await Promise.all([
    getAiStatus(user),
    Promise.resolve(getCrisisResources(user)),
  ]);
  return <SettingsView status={status} resources={resources} />;
}
