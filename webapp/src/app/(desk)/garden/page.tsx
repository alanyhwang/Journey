import { getCurrentUser, getGarden } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { MoodGarden } from '@/components/delight/mood-garden';

export const metadata: Metadata = { title: 'Mood garden · Journey' };

export default async function GardenPage() {
  await connection();
  const user = await getCurrentUser();
  const garden = await getGarden(user);
  return <MoodGarden garden={garden} hemisphere={user.hemisphere} />;
}
