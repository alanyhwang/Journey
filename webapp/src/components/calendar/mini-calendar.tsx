'use client';

import { monthOf, type MonthView } from '@journey/backend/shared';
import Link from 'next/link';

import { useSceneFocus } from '@/components/scene/scene-provider';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';
import { buildMonthGrid, formatMonthTitle, WEEKDAYS } from '@/lib/calendar-grid';
import { positionOfDate, positionOfMonth } from '@/lib/scene/position';

import { DayCell } from './day-cell';
import { MoodLegend } from './mood-legend';
import { useCalendarMonth } from './use-calendar-month';
import { useMonthViews } from './use-month-views';

const MONTHS_BY_KEY: Record<string, number> = {
  ArrowLeft: -1,
  PageUp: -1,
  ArrowRight: 1,
  PageDown: 1,
};

export function MiniCalendar({ initial }: { initial: MonthView }) {
  const { today } = initial;
  const thisMonth = monthOf(today);
  const { month, openDate, slide, showMonth, stepMonths, wheelMonths } = useCalendarMonth(today);
  const view = useMonthViews(initial, month);

  const showsOpenDate = openDate !== null && monthOf(openDate) === month;
  useSceneFocus(showsOpenDate ? positionOfDate(openDate) : positionOfMonth(month));

  const byDate = new Map((view?.days ?? []).map((day) => [day.date, day]));
  const weeks = buildMonthGrid(month);
  const [monthName] = formatMonthTitle(month).split(' ');

  return (
    <section
      aria-label="Calendar"
      className="px-frame px-paper m-1 flex flex-col px-3 pt-2 pb-3"
      onKeyDown={(e) => {
        const delta = MONTHS_BY_KEY[e.key];
        if (!delta) return;
        e.preventDefault();
        stepMonths(delta);
      }}
      onWheel={(e) => wheelMonths(e.deltaY)}
    >
      <header className="flex items-center justify-between">
        <WoodenButton
          shape="round"
          size="sm"
          aria-label="Previous month"
          onClick={() => stepMonths(-1)}
        >
          <ChevronLeftIcon />
        </WoodenButton>
        <div className="flex flex-col items-center">
          <h2 aria-live="polite" className="font-display text-xl leading-tight font-bold">
            {formatMonthTitle(month)}
          </h2>
          {month !== thisMonth ? (
            <button
              data-sound="tick"
              type="button"
              onClick={() => showMonth(thisMonth)}
              className="px-leaf cursor-pointer px-2 text-xs font-bold"
            >
              Back to this month
            </button>
          ) : (
            <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
              This month
            </span>
          )}
        </div>
        <WoodenButton shape="round" size="sm" aria-label="Next month" onClick={() => stepMonths(1)}>
          <ChevronRightIcon />
        </WoodenButton>
      </header>

      <div className="mt-2 grid grid-cols-7 gap-1" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d} className="text-center text-xs font-bold text-ink-soft">
            {d.slice(0, 2)}
          </span>
        ))}
      </div>

      <div className="overflow-hidden">
        <div
          key={month}
          role="grid"
          aria-label={formatMonthTitle(month)}
          aria-busy={view ? undefined : true}
          className={`mt-1 grid gap-1 ${slide ? `cal-slide-${slide}` : ''}`}
        >
          {weeks.map((week, w) => (
            <div key={w} role="row" className="grid grid-cols-7 gap-1">
              {week.map((date, i) => (
                <div key={date ?? `empty-${w}-${i}`} role="gridcell">
                  {date ? (
                    <DayCell
                      date={date}
                      today={today}
                      selected={date === openDate}
                      day={byDate.get(date)}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {view && view.days.length > 0 ? (
        <Link
          href={`/recap/${month}`}
          data-sound="tick"
          className="mt-2 block bg-[#f3e6cf] py-1 text-center font-display text-xs font-bold text-ink hover:bg-[#ecdcbd]"
        >
          📜 {month === thisMonth ? `${monthName} so far…` : `${monthName} in review`}
        </Link>
      ) : null}
      <MoodLegend />
    </section>
  );
}
