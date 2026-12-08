import { exportJournal, getCurrentUser, isIsoDate, todayIn } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { PrintableJournal } from '@/components/print/printable-journal';

export const metadata: Metadata = { title: 'Printable journal · Journey' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * The printable journal (plan §3.13): every written day, laid out for paper. "Save as PDF"
 * in the browser's print dialog makes the PDF, so no extra software runs on the server.
 */
export default async function PrintPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const user = await getCurrentUser();
  const from = isIsoDate(one(params.from)) ? one(params.from) : null;
  const to = isIsoDate(one(params.to)) ? one(params.to) : null;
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
