import { getCurrentUser, getJournalDay, isIsoDate, todayIn } from '@journey/backend';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';

import { JournalSpread } from '@/components/journal/journal-spread';
import { formatShortDate } from '@/lib/format-date';

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!isIsoDate(date)) return { title: 'Journey' };
  return { title: `${formatShortDate(date, date)} · Journey` };
}

/**
 * One date of the journal. Invalid dates 404; future dates bounce to today (plan D7);
 * past dates without entries show a blank page ready for backfilling.
 */
export default async function JournalDatePage({ params }: Props) {
  const { date } = await params;
  await connection();
  if (!isIsoDate(date)) notFound();

  const user = await getCurrentUser();
  const today = todayIn(user.timezone);
  if (date > today) redirect(`/journal/${today}`);

  const day = await getJournalDay(user, date);
  return <JournalSpread day={day} timezone={user.timezone} />;
}
