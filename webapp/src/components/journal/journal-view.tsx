import type { JournalDayView } from '@journey/backend/shared';
import Link from 'next/link';

import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { woodenClasses } from '@/components/ui/wooden-button';
import { formatLongDate, formatShortDate, relativeDay } from '@/lib/format-date';

import { JournalBook } from './journal-book';

/**
 * The journal beside the calendar (plan §3.3): a wooden sign with the date and page
 * arrows, then the two-page book — gratitude on the left, reframes on the right — which
 * turns its pages when the date changes. Sized to leave the meadow visible around it.
 */
export function JournalView({ day }: { day: JournalDayView }) {
  return (
    <div className="flex h-[min(600px,calc(100dvh-250px))] w-full max-w-[860px] flex-col gap-3 pt-3">
      <header className="flex items-center justify-center gap-3">
        <PageLink date={day.previousDate} today={day.today} direction="previous" />
        <div className="px-frame px-wood m-1 flex min-w-[360px] flex-col items-center px-5 py-1.5">
          <h1 className="font-display text-2xl leading-tight font-bold">
            {formatLongDate(day.date, day.today)}
          </h1>
          <p className="text-xs font-bold tracking-[0.14em] text-[#fbe7c6] uppercase">
            {relativeDay(day.date, day.today)}
          </p>
        </div>
        <PageLink date={day.nextDate} today={day.today} direction="next" />
        {day.isToday ? null : (
          <Link
            data-sound="tick"
            href={`/journal/${day.today}`}
            className="px-frame px-btn m-1 px-3 py-1.5 font-display text-base font-bold"
          >
            Today
          </Link>
        )}
      </header>

      <JournalBook day={day} />
    </div>
  );
}

function PageLink({
  date,
  today,
  direction,
}: {
  date: string | null;
  today: string;
  direction: 'previous' | 'next';
}) {
  const icon = direction === 'previous' ? <ChevronLeftIcon /> : <ChevronRightIcon />;
  const label = direction === 'previous' ? 'Previous written day' : 'Next written day';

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
