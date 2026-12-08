import { thinkingTrap, type JournalExport } from '@journey/backend/shared';

import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, SunIcon } from '@/components/ui/icons';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { formatLongDate } from '@/lib/format-date';

import { PrintControls } from './print-controls';

type Day = JournalExport['days'][number];

/**
 * The printable journal (plan §3.13): a cover, then each month and each written day with its
 * gratitude and reframes, in the journal's fonts. On screen it's a paper preview with print
 * controls; on paper (or "Save as PDF") the meadow and controls disappear (see globals.css).
 */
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
  const months = new Map<string, Day[]>();
  for (const day of days) {
    const m = day.date.slice(0, 7);
    months.set(m, [...(months.get(m) ?? []), day]);
  }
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
            {days.length} {days.length === 1 ? 'day' : 'days'} · {entries}{' '}
            {entries === 1 ? 'entry' : 'entries'}
          </p>
        </header>

        {[...months].map(([month, list]) => (
          <section key={month} className="print-month mt-8" aria-label={formatMonthTitle(month)}>
            <h2 className="mb-4 font-display text-3xl font-bold text-meadow">
              {formatMonthTitle(month)}
            </h2>
            {list.map((day) => (
              <DayBlock key={day.date} day={day} today={today} />
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}

function DayBlock({ day, today }: { day: Day; today: string }) {
  const gratitude = day.entries.filter((e) => e.type === 'gratitude');
  const reframes = day.entries.filter((e) => e.type === 'reframe');
  return (
    <section className="print-day mb-6 border-t-2 border-dashed border-[#e3d6bc] pt-3">
      <h3 className="font-display text-xl font-bold">{formatLongDate(day.date, today)}</h3>
      {gratitude.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2">
          {gratitude.map((e) => (
            <li key={e.id} className="print-entry flex gap-3">
              <SunIcon className="mt-1.5 shrink-0" />
              <div>
                <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap">{e.body}</p>
                <Meta mood={e.moodRating} tags={e.tags} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {reframes.map((e) => (
        <div key={e.id} className="print-entry mt-3 flex gap-3">
          <CloudToSunIcon className="mt-1.5 shrink-0" />
          <div className="flex flex-col gap-0.5">
            <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap">{e.body}</p>
            {e.reframe?.automaticThought ? (
              <p className="font-hand text-xl leading-tight whitespace-pre-wrap text-ink-soft">
                Thought: {e.reframe.automaticThought}
              </p>
            ) : null}
            {e.reframe?.finalReframe ? (
              <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap text-meadow">
                ☀ {e.reframe.finalReframe}
              </p>
            ) : (
              <p className="font-hand text-xl text-ink-soft">(draft)</p>
            )}
            <p className="text-xs font-bold text-ink-soft">{reframeNotes(e.reframe)}</p>
            <Meta mood={null} tags={e.tags} />
          </div>
        </div>
      ))}
    </section>
  );
}

/** "Mood 1 → 4 · Mind reading, Catastrophising" */
function reframeNotes(r: Day['entries'][number]['reframe']): string {
  if (!r) return '';
  return [
    r.moodBefore !== null && r.moodAfter !== null ? `Mood ${r.moodBefore} → ${r.moodAfter}` : null,
    r.thinkingTraps.length > 0
      ? r.thinkingTraps.map((t) => thinkingTrap(t)?.name ?? t).join(', ')
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function Meta({ mood, tags }: { mood: number | null; tags: string[] }) {
  if (mood === null && tags.length === 0) return null;
  return (
    <div className="mt-0.5 flex items-center gap-2">
      {mood !== null ? <FlowerRow value={mood} size={14} /> : null}
      {tags.length > 0 ? (
        <span className="font-display text-xs font-bold text-[#3e6b33]">
          {tags.map((t) => `#${t}`).join(' ')}
        </span>
      ) : null}
    </div>
  );
}
