import { seasonOfMonth, type MonthRecap } from '@journey/backend/shared';

import { FlowerLink } from '@/components/delight/mood-garden';
import { FlowerRow } from '@/components/ui/felt-flower';
import type { Hemisphere } from '@/lib/season';

import { MoodLine } from './mood-line';

const dayOfMonth = (date: string) => Number(date.slice(8, 10));

export function MonthFlowers({
  recap,
  monthName,
  hemisphere,
}: {
  recap: MonthRecap;
  monthName: string;
  hemisphere: Hemisphere;
}) {
  if (recap.daysWritten === 0) {
    return (
      <p className="mt-6 text-center font-hand text-2xl leading-snug text-ink-soft">
        Nothing written in {monthName} yet. Every day you write plants a flower here.
      </p>
    );
  }

  const season = seasonOfMonth(Number(recap.month.slice(5, 7)), hemisphere);
  const flowersByDay = new Map(recap.flowers.map((f) => [dayOfMonth(f.date), f]));

  return (
    <>
      <ul
        aria-label={`${monthName} garden`}
        className={`grid h-[50px] items-end border-b-4 ${
          season === 'winter' ? 'border-[#e6eef6]' : 'border-[#9fd47a]'
        }`}
        style={{ gridTemplateColumns: `repeat(${recap.daysInMonth}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: recap.daysInMonth }, (_, i) => {
          const flower = flowersByDay.get(i + 1);
          return (
            <li key={i} className="flex justify-center">
              {flower ? <FlowerLink flower={flower} today={recap.today} /> : null}
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className="h-2.5 bg-[#7e5234]" />

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Stat label="days written" value={`${recap.daysWritten}`} />
        <Stat label="gratitudes" value={`${recap.gratitudeCount}`} />
        <Stat label="reframes" value={`${recap.reframeCount}`} />
      </dl>

      <div className="mt-4">
        <p className="flex items-center justify-between text-xs font-bold tracking-[0.1em] text-ink-soft uppercase">
          Mood across the month
          {recap.averageMood !== null ? (
            <span className="flex items-center gap-1 normal-case">
              average <FlowerRow value={Math.round(recap.averageMood)} size={12} />
              {recap.averageMood}
            </span>
          ) : null}
        </p>
        <MoodLine points={recap.moodLine} daysInMonth={recap.daysInMonth} />
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-frame px-frame-sm m-1 bg-paper py-1.5">
      <dd className="font-display text-2xl font-bold text-ink">{value}</dd>
      <dt className="text-[11px] font-bold tracking-[0.1em] text-ink-soft uppercase">{label}</dt>
    </div>
  );
}
