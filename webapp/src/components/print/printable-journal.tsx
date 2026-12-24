import { monthOf, type IsoMonth, type JournalExport } from '@journey/backend/shared';

import { SunIcon } from '@/components/ui/icons';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { countNoun } from '@/lib/count-noun';
import { formatLongDate } from '@/lib/format-date';

import { PrintControls } from './print-controls';
import { PrintableDay } from './printable-day';

type Day = JournalExport['days'][number];

function daysByMonth(days: Day[]): [IsoMonth, Day[]][] {
  const months = new Map<IsoMonth, Day[]>();
  for (const day of days) {
    const month = monthOf(day.date);
    months.set(month, [...(months.get(month) ?? []), day]);
  }
  return [...months];
}

export function PrintableJournal({
  name,
  today,
  days,
  from,
  to,
  firstDate,
}: {
  name: string;
  today: string;
  days: Day[];
  from: string | null;
  to: string | null;
  firstDate: string | null;
}) {
  const entries = days.reduce((n, d) => n + d.entries.length, 0);
  const first = days[0]?.date;
  const last = days.at(-1)?.date;

  return (
    <main className="print-journal pointer-events-auto mx-auto my-6 flex max-w-[820px] flex-col gap-4 px-4">
      <PrintControls from={from} to={to} today={today} firstDate={firstDate} />

      <article className="print-sheet px-frame bg-page px-12 py-10 text-ink">
        <header className="print-cover flex flex-col items-center gap-2 border-b-4 border-double border-[#e3d6bc] pb-8 text-center">
          <SunIcon scale={4} />
          <h1 className="font-display text-5xl font-bold text-meadow">Journey</h1>
          <p className="font-hand text-3xl">{name}’s journal</p>
          <p className="font-display text-sm tracking-[0.12em] text-ink-soft uppercase">
            {first && last
              ? `${formatLongDate(first, today)} – ${formatLongDate(last, today)}`
              : 'Nothing written yet'}
          </p>
          <p className="font-display text-sm text-ink-soft">
            {countNoun(days.length, 'day', 'days')} · {countNoun(entries, 'entry', 'entries')}
          </p>
        </header>

        {daysByMonth(days).map(([month, list]) => (
          <section key={month} className="print-month mt-8" aria-label={formatMonthTitle(month)}>
            <h2 className="mb-4 font-display text-3xl font-bold text-meadow">
              {formatMonthTitle(month)}
            </h2>
            {list.map((day) => (
              <PrintableDay key={day.date} day={day} today={today} />
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
