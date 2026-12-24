import { getCurrentUser, getJournalDay, todayIn } from '@journey/backend';
import { connection } from 'next/server';

import { JournalView } from '@/components/journal/journal-view';

export default async function Home() {
  await connection();
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null;

  const day = await getJournalDay(user, todayIn(user.timezone));
  return <JournalView day={day} />;
}
