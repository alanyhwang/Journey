import { getCurrentUser, getJournalDay, todayIn } from '@journey/backend';
import { connection } from 'next/server';

import { JournalView } from '@/components/journal/journal-view';

/** Opening the app lands on today's journal page, beside the calendar (plan §2). */
export default async function Home() {
  await connection();
  // The desk layout explains a missing database; nothing to show here then.
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null;

  const day = await getJournalDay(user, todayIn(user.timezone));
  return <JournalView day={day} />;
}
