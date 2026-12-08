import { getCurrentUser, getMonthRecap, isIsoMonth, monthOf, todayIn } from '@journey/backend';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';

import { RecapView } from '@/components/insight/recap-view';
import { formatMonthTitle } from '@/lib/calendar-grid';

type Props = { params: Promise<{ month: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month } = await params;
  return { title: isIsoMonth(month) ? `${formatMonthTitle(month)} · Journey` : 'Journey' };
}

/** The "Month in review" spread (plan §3.9). Future months bounce to this month. */
export default async function RecapPage({ params }: Props) {
  const { month } = await params;
  await connection();
  if (!isIsoMonth(month)) notFound();
  const user = await getCurrentUser();
  const current = monthOf(todayIn(user.timezone));
  if (month > current) redirect(`/recap/${current}`);
  return <RecapView recap={await getMonthRecap(user, month)} hemisphere={user.hemisphere} />;
}
