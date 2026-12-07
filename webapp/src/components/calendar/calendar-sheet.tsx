import type { CalendarDay, IsoDate, MonthView } from '@journey/backend/shared';
import Link from 'next/link';

import { FeltFlower } from '@/components/ui/felt-flower';
import {
  buildMonthGrid,
  formatMonthTitle,
  moodColor,
  moodSize,
  WEEKDAYS,
} from '@/lib/calendar-grid';
import { formatLongDate } from '@/lib/format-date';

/**
 * One paper page of the wall calendar: weekday header + 6-week grid. Written days carry a
 * felted flower coloured/sized by the day's mood; today is ringed in sunshine; future days
 * are greyed out and can't be opened (plan §3.2, D7).
 */
export function CalendarSheet({ view, today }: { view: MonthView; today: IsoDate }) {
  const byDate = new Map(view.days.map((d) => [d.date, d]));
  const weeks = buildMonthGrid(view.month);

  return (
    <div className="flex h-full flex-col rounded-hand border-2 border-ink bg-paper bg-grain px-6 pt-4 pb-5 shadow-panel">
      <div className="grid grid-cols-7 gap-2 pb-2" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span
            key={d}
            className="text-center text-xs font-extrabold tracking-[0.14em] text-ink-soft uppercase"
          >
            {d}
          </span>
        ))}
      </div>
      <div
        role="grid"
        aria-label={formatMonthTitle(view.month)}
        className="grid flex-1 grid-rows-6 gap-2"
      >
        {weeks.map((week, w) => (
          <div key={w} role="row" className="grid grid-cols-7 gap-2">
            {week.map((date, i) => (
              <div key={date ?? `empty-${w}-${i}`} role="gridcell" className="min-h-0">
                {date ? <DayCell date={date} today={today} day={byDate.get(date)} /> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function DayCell({ date, today, day }: { date: IsoDate; today: IsoDate; day?: CalendarDay }) {
  const dayNumber = Number(date.slice(8));
  const isToday = date === today;
  const isFuture = date > today;
  const entries = day ? day.gratitudeCount + day.reframeCount : 0;

  const base =
    'relative flex h-full flex-col rounded-xl border-2 px-2 pt-1 pb-1.5 transition-[transform,background-color,box-shadow] duration-150';

  if (isFuture) {
    return (
      <div
        aria-disabled="true"
        aria-label={`${formatLongDate(date, today)}, not yet`}
        className={`${base} border-dashed border-[#e7dcc5] text-ink-soft/40`}
      >
        <span className="font-hand text-xl leading-none">{dayNumber}</span>
      </div>
    );
  }

  const label = day
    ? `${formatLongDate(date, today)}: ${entries} ${entries === 1 ? 'entry' : 'entries'}${
        day.dayMood !== null ? `, mood ${day.dayMood} of 5` : ''
      }`
    : `${formatLongDate(date, today)}: no entries yet`;

  return (
    <Link
      data-sound="tick"
      href={`/journal/${date}`}
      aria-label={label}
      title={day ? undefined : 'Write about this day'}
      className={`${base} group hover:-translate-y-0.5 hover:shadow-[0_3px_0_rgb(74_53_39/0.15)] ${
        isToday
          ? 'border-sunshine bg-[#fff4cf] shadow-[0_0_0_3px_rgb(246_199_68/0.35)]'
          : day
            ? 'border-[#e3d6bc] bg-page hover:bg-[#fffaf0]'
            : 'border-dashed border-[#e3d6bc] hover:border-solid hover:bg-page'
      }`}
    >
      <span className="flex items-baseline justify-between">
        <span className={`font-hand text-xl leading-none ${isToday ? 'font-bold' : ''}`}>
          {dayNumber}
        </span>
        {isToday ? (
          <span className="text-[10px] font-extrabold tracking-[0.12em] text-[#8a6410] uppercase">
            Today
          </span>
        ) : null}
      </span>
      {day ? (
        <span className="flex flex-1 items-center justify-center">
          <FeltFlower on size={moodSize(day.dayMood)} color={moodColor(day.dayMood)} />
        </span>
      ) : null}
    </Link>
  );
}

/** Small legend explaining the flower markers. */
export function MoodLegend() {
  const steps: (number | null)[] = [1, 2, 3, 4, 5];
  return (
    <div className="flex items-center gap-3 rounded-full border-2 border-[#e3d6bc] bg-paper/95 px-4 py-1 text-xs font-bold text-ink-soft shadow-panel">
      <span>Day mood:</span>
      {steps.map((m) => (
        <span key={String(m)} className="flex items-center gap-0.5">
          <FeltFlower on size={moodSize(m)} color={moodColor(m)} felt={false} />
          <span>{m}</span>
        </span>
      ))}
      <span className="ml-1 flex items-center gap-0.5">
        <FeltFlower on size={moodSize(null)} color={moodColor(null)} felt={false} />
        <span>not rated</span>
      </span>
    </div>
  );
}
