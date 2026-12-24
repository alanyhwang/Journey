'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { DateField } from '@/components/ui/date-field';

export function PrintControls({
  from,
  to,
  today,
  firstDate,
}: {
  from: string | null;
  to: string | null;
  today: string;
  firstDate: string | null;
}) {
  const router = useRouter();
  const [start, setStart] = useState(from ?? '');
  const [end, setEnd] = useState(to ?? '');

  const apply = () => {
    const params = new URLSearchParams();
    if (start) params.set('from', start);
    if (end) params.set('to', end);
    const query = params.toString();
    router.replace(query ? `/print?${query}` : '/print');
  };

  return (
    <div className="print-controls px-frame flex flex-wrap items-center gap-3 bg-paper px-4 py-3">
      <Link href={`/journal/${today}`} data-sound="tick" className="font-display text-sm font-bold">
        ← Back to the journal
      </Link>
      <span className="flex-1" />
      <DateField
        label="From"
        value={start}
        min={firstDate ?? undefined}
        max={today}
        onChange={setStart}
      />
      <DateField label="to" value={end} max={today} onChange={setEnd} />
      <button
        type="button"
        data-sound="tick"
        onClick={apply}
        className="px-frame px-frame-sm px-btn m-1 px-3 py-1 font-display text-sm font-bold"
      >
        Show
      </button>
      <button
        type="button"
        data-sound="wood"
        onClick={() => window.print()}
        className="px-frame px-frame-sm px-wood m-1 px-3 py-1 font-display text-sm font-bold"
      >
        Print / Save as PDF
      </button>
    </div>
  );
}
