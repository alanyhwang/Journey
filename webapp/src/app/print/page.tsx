import { exportJournal, getCurrentUser, isIsoDate, todayIn } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { PrintableJournal } from '@/components/print/printable-journal';
import { firstParam, type SearchParams } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Printable journal · Journey' };

type Props = { searchParams: Promise<SearchParams> };

function isoDateParam(params: SearchParams, key: string) {
  const value = firstParam(params, key);
  return isIsoDate(value) ? value : null;
}

export default async function PrintPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const user = await getCurrentUser();
  const from = isoDateParam(params, 'from');
  const to = isoDateParam(params, 'to');
  const data = await exportJournal(user);
  const days = data.days.filter(
    (d) => d.entries.length > 0 && (!from || d.date >= from) && (!to || d.date <= to),
  );
  return (
    <PrintableJournal
      name={user.name}
      today={todayIn(user.timezone)}
      days={days}
      from={from}
      to={to}
      firstDate={data.days[0]?.date ?? null}
    />
  );
}
