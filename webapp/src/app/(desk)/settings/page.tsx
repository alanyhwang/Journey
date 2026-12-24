import { getAiStatus, getCrisisResources, getCurrentUser } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { SettingsView } from '@/components/settings/settings-view';

export const metadata: Metadata = { title: 'Settings · Journey' };

export default async function SettingsPage() {
  await connection();
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null;

  const [status, resources] = await Promise.all([
    getAiStatus(user),
    Promise.resolve(getCrisisResources(user)),
  ]);
  return <SettingsView status={status} resources={resources} />;
}
