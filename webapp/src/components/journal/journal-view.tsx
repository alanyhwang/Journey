import { monthOf, type JournalDayView } from '@journey/backend/shared';
import Link from 'next/link';

import { DecorProvider } from '@/components/decor/decor-provider';
import { DecorToggle, DecorTray } from '@/components/decor/decor-tray';
import { ChevronLeftIcon, ChevronRightIcon, GripIcon } from '@/components/ui/icons';
import { woodenClasses } from '@/components/ui/wooden-button';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { formatLongDate, formatShortDate, relativeDay } from '@/lib/format-date';

import { JournalBook } from './journal-book';

/**
 * The journal beside the calendar (plan §3.3): a walnut-bound book. Its top band carries
 * the date on a paper bookplate between the page arrows, a "Today" bookmark, and a grip;
 * the band is also the handle for dragging the journal around (DeskShell moves it).
 * Below it, the two pages — gratitude on the left, reframes on the right — turn when the
 * date changes. "Decorate" opens the sticker drawer in the sidebar (phase 6).
 */
export function JournalView({ day }: { day: JournalDayView }) {
  // Each month in the book ends with its "Month in review" spread (plan §3.9).
  const month = monthOf(day.date);
  const endsMonth = day.exists && (!day.nextDate || monthOf(day.nextDate) !== month);
  const next = endsMonth
    ? {
        href: `/recap/${month}`,
        label: `${formatMonthTitle(month).split(' ')[0]} in review`,
      }
    : null;
  return (
    <DecorProvider day={day}>
      <div className="px-frame m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col bg-walnut [--hi:#8e5a33] [--lo:#3f2614]">
        <header
          data-drag-handle
          title="Drag to move the journal · double-click to put it back"
          className="grid cursor-grab touch-none grid-cols-[1fr_auto_1fr] items-center gap-3 px-2.5 py-2 select-none active:cursor-grabbing"
        >
          <button
            type="button"
            data-drag-handle
            data-drag-grip
            aria-label="Move the journal (drag, or use the arrow keys; Home puts it back)"
            className="flex size-8 cursor-grab items-center justify-center justify-self-start text-[#d9a468] hover:text-cream active:cursor-grabbing"
          >
            <GripIcon />
          </button>

          <nav aria-label="Journal pages" className="flex items-center gap-2">
            <PageLink date={day.previousDate} today={day.today} direction="previous" />
            <div className="px-frame px-frame-sm m-1 flex min-w-[300px] flex-col items-center bg-paper px-4 py-1 [--drop:transparent]">
              <h1 className="font-display text-xl leading-tight font-bold text-ink">
                {formatLongDate(day.date, day.today)}
              </h1>
              <p className="text-[11px] leading-tight font-bold tracking-[0.14em] text-ink-soft uppercase">
                {relativeDay(day.date, day.today)}
              </p>
            </div>
            <PageLink date={day.nextDate} today={day.today} direction="next" to={next} />
          </nav>

          <div className="flex items-center gap-1 justify-self-end">
            <DecorToggle />
            {day.isToday ? null : (
              <Link
                data-sound="tick"
                href={`/journal/${day.today}`}
                className="px-frame px-frame-sm m-1 block bg-felt-rose px-3 py-1 font-display text-sm font-bold text-ink [--drop:transparent] hover:brightness-105"
              >
                Today
              </Link>
            )}
          </div>
        </header>

        <JournalBook day={day} />
      </div>
      <DecorTray />
    </DecorProvider>
  );
}

function PageLink({
  date,
  today,
  direction,
  to = null,
}: {
  date: string | null;
  today: string;
  direction: 'previous' | 'next';
  /** Somewhere else to go instead of a day (the month's review). */
  to?: { href: string; label: string } | null;
}) {
  const icon = direction === 'previous' ? <ChevronLeftIcon /> : <ChevronRightIcon />;
  const label = direction === 'previous' ? 'Previous written day' : 'Next written day';

  if (to) {
    return (
      <Link
        href={to.href}
        data-sound="wood"
        aria-label={to.label}
        title={to.label}
        className={woodenClasses({ shape: 'round', size: 'sm' })}
      >
        {icon}
      </Link>
    );
  }
  if (!date) {
    return (
      <span
        aria-hidden="true"
        className={`${woodenClasses({ shape: 'round', size: 'sm' })} pointer-events-none opacity-35`}
      >
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={`/journal/${date}`}
      data-sound="wood"
      aria-label={`${label}: ${formatShortDate(date, today)}`}
      title={formatShortDate(date, today)}
      className={woodenClasses({ shape: 'round', size: 'sm' })}
    >
      {icon}
    </Link>
  );
}
