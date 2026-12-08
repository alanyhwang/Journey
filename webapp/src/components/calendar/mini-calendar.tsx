'use client';

import {
  addMonthsToMonth,
  isIsoDate,
  monthOf,
  type CalendarDay,
  type IsoDate,
  type IsoMonth,
  type MonthView,
} from '@journey/backend/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { useSceneFocus } from '@/components/scene/scene-provider';
import { FeltFlower } from '@/components/ui/felt-flower';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';
import { buildMonthGrid, formatMonthTitle, moodColor, WEEKDAYS } from '@/lib/calendar-grid';
import { formatLongDate } from '@/lib/format-date';
import { positionOfDate, positionOfMonth } from '@/lib/scene/position';

const WHEEL_COOLDOWN_MS = 450;

/** The date the journal is showing: `/` is today, `/journal/<date>` that date. */
function selectedFrom(pathname: string, today: IsoDate): IsoDate | null {
  if (pathname === '/') return today;
  const date = /^\/journal\/([^/]+)$/.exec(pathname)?.[1];
  return date && isIsoDate(date) && date <= today ? date : null;
}

/**
 * The sidebar's month calendar (plan §3.2): pick a day and the journal beside it turns to
 * that page. Flip months with the arrows, ←/→ (or PageUp/PageDown) while it has focus, or
 * the mouse wheel; it follows the journal into other months by itself. Months load from
 * /api/calendar (neighbours prefetched) and reload after the journal changes (the layout
 * hands in a fresh `initial` then). The meadow shows the season of the month on display.
 */
export function MiniCalendar({ initial }: { initial: MonthView }) {
  const today = initial.today;
  const thisMonth = monthOf(today);
  const selected = selectedFrom(usePathname(), today);
  const { play } = usePreferences();

  const [views, setViews] = useState<Partial<Record<IsoMonth, MonthView>>>({
    [initial.month]: initial,
  });
  const [month, setMonth] = useState<IsoMonth>(monthOf(selected ?? today));
  const [slide, setSlide] = useState<'forward' | 'back' | null>(null);

  // A fresh `initial` means the journal changed: refetch what's cached (version bump).
  const [seen, setSeen] = useState(initial);
  const [version, setVersion] = useState(0);
  if (seen !== initial) {
    setSeen(initial);
    setVersion((v) => v + 1);
    setViews((v) => ({ ...v, [initial.month]: initial }));
  }

  const go = (to: IsoMonth) => {
    if (to === month) return;
    setSlide(to > month ? 'forward' : 'back');
    setMonth(to);
  };

  // Follow the journal when it opens a day in another month.
  const [followed, setFollowed] = useState(selected);
  if (followed !== selected) {
    setFollowed(selected);
    if (selected && monthOf(selected) !== month) go(monthOf(selected));
  }

  const fetched = useRef(new Map<IsoMonth, number>());
  useEffect(() => {
    for (const m of [month, addMonthsToMonth(month, -1), addMonthsToMonth(month, 1)]) {
      if (m === initial.month || fetched.current.get(m) === version) continue;
      fetched.current.set(m, version);
      fetch(`/api/calendar/${m}`)
        .then((res) => (res.ok ? (res.json() as Promise<MonthView>) : Promise.reject(res)))
        .then((view) => setViews((v) => ({ ...v, [m]: view })))
        .catch(() => fetched.current.delete(m));
    }
  }, [month, version, initial.month]);

  // The meadow follows the calendar: the selected day's season, or the month browsed to.
  useSceneFocus(
    selected && monthOf(selected) === month ? positionOfDate(selected) : positionOfMonth(month),
  );

  const step = (delta: number) => {
    play('calendar');
    go(addMonthsToMonth(month, delta));
  };
  const lastWheel = useRef(0);

  const view = views[month];
  const byDate = new Map((view?.days ?? []).map((d) => [d.date, d]));
  const weeks = buildMonthGrid(month);

  return (
    <section
      aria-label="Calendar"
      className="px-frame px-paper m-1 flex flex-col px-3 pt-2 pb-3"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          step(1);
        }
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 20) return;
        const now = Date.now();
        if (now - lastWheel.current < WHEEL_COOLDOWN_MS) return;
        lastWheel.current = now;
        step(e.deltaY > 0 ? 1 : -1);
      }}
    >
      <header className="flex items-center justify-between">
        <WoodenButton shape="round" size="sm" aria-label="Previous month" onClick={() => step(-1)}>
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
              onClick={() => {
                play('calendar');
                go(thisMonth);
              }}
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
        <WoodenButton shape="round" size="sm" aria-label="Next month" onClick={() => step(1)}>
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
                      selected={date === selected}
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
          📜{' '}
          {month === thisMonth
            ? `${formatMonthTitle(month).split(' ')[0]} so far…`
            : `${formatMonthTitle(month).split(' ')[0]} in review`}
        </Link>
      ) : null}
      <MoodLegend />
    </section>
  );
}

function DayCell({
  date,
  today,
  selected,
  day,
}: {
  date: IsoDate;
  today: IsoDate;
  selected: boolean;
  day?: CalendarDay;
}) {
  const dayNumber = Number(date.slice(8));
  const isToday = date === today;
  const base = 'relative flex h-11 flex-col items-center pt-1 font-display text-base leading-none';

  if (date > today) {
    return (
      <div
        aria-disabled="true"
        aria-label={`${formatLongDate(date, today)}, not yet`}
        className={`${base} text-ink-soft/50`}
      >
        {dayNumber}
      </div>
    );
  }

  const entries = day ? day.gratitudeCount + day.reframeCount : 0;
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
      aria-current={selected ? 'date' : undefined}
      title={day ? undefined : 'Write about this day'}
      className={`${base} ${
        selected
          ? 'bg-sunshine text-ink shadow-[inset_0_0_0_3px_#3a2a1e]' // frame drawn inside: edge cells aren't clipped
          : isToday
            ? 'bg-[#fff1c4] hover:bg-[#ffe9a8]'
            : 'hover:bg-[#f3e6cf]'
      }`}
    >
      {dayNumber}
      {day ? (
        <span className="absolute bottom-0.5">
          <FeltFlower on size={14} color={moodColor(day.dayMood)} />
        </span>
      ) : null}
      {isToday && !selected ? (
        <span aria-hidden="true" className="absolute right-0.5 bottom-0.5 size-1.5 bg-meadow" />
      ) : null}
    </Link>
  );
}

/** Which flower colour means which day mood. */
function MoodLegend() {
  const steps: (number | null)[] = [1, 2, 3, 4, 5, null];
  return (
    <div className="mt-2 flex items-center justify-between border-t-2 border-dashed border-[#e3d6bc] pt-2 text-xs font-bold text-ink-soft">
      <span>Mood</span>
      {steps.map((m) => (
        <span key={String(m)} className="flex items-center gap-0.5">
          <FeltFlower on size={14} color={moodColor(m)} />
          {m ?? '–'}
        </span>
      ))}
    </div>
  );
}
