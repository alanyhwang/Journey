import { monthOf, type JournalDayView } from '@journey/backend/shared';
import Link from 'next/link';

import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { WoodenLink, woodenClasses } from '@/components/ui/wooden-button';
import { Wordmark } from '@/components/ui/wordmark';
import { formatLongDate, formatShortDate, relativeDay } from '@/lib/format-date';

import { GratitudePage } from './gratitude-page';
import { ReframePage } from './reframe-page';
import { TimezoneSync } from './timezone-sync';

/**
 * The open journal for one date (plan §3.3): header with page navigation, then the
 * two-page spread — gratitude on the left, reframes on the right. Page-flip animation
 * arrives in phase 3; for now navigation is plain links.
 */
export function JournalSpread({ day, timezone }: { day: JournalDayView; timezone: string }) {
  const title = formatLongDate(day.date, day.today);
  const emptyMessage = day.isToday
    ? 'A fresh page for today. What made you smile?'
    : `Write about ${formatShortDate(day.date, day.today)}?`;

  return (
    <main className="mx-auto flex h-dvh max-w-[1440px] min-w-[1024px] flex-col gap-5 px-10 pt-5 pb-8">
      <TimezoneSync current={timezone} />

      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-6">
        <Wordmark />

        <nav aria-label="Journal pages" className="flex items-center gap-5">
          <PageLink date={day.previousDate} today={day.today} direction="previous" />
          <div className="min-w-[340px] text-center">
            <h1 className="font-display text-5xl leading-tight font-bold">{title}</h1>
            <p className="text-sm font-bold tracking-[0.12em] text-ink-soft uppercase">
              {relativeDay(day.date, day.today)}
            </p>
          </div>
          <PageLink date={day.nextDate} today={day.today} direction="next" />
        </nav>

        <div className="flex items-center justify-end gap-5">
          <WoodenLink href={`/?month=${monthOf(day.date)}`} size="sm" className="gap-2">
            <CalendarIcon />
            Calendar
          </WoodenLink>
          {day.isToday ? null : (
            <Link
              href={`/journal/${day.today}`}
              className="-mt-5 flex h-[76px] w-[60px] items-start justify-center bg-felt-rose pt-3 font-display text-2xl font-bold text-ink [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)] hover:brightness-105"
            >
              Today
            </Link>
          )}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2 rounded-[26px] border-[3px] border-walnut-dark bg-wood-dark p-3.5 shadow-[0_10px_24px_rgb(74_53_39/0.3)]">
        <GratitudePage
          key={`g-${day.date}`}
          date={day.date}
          entries={day.gratitude}
          emptyMessage={emptyMessage}
        />
        <ReframePage key={`r-${day.date}`} date={day.date} entries={day.reframes} />
      </div>
    </main>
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
        className={`${woodenClasses({ shape: 'round', size: 'sm' })} opacity-30`}
      >
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={`/journal/${date}`}
      aria-label={`${label}: ${formatShortDate(date, today)}`}
      title={formatShortDate(date, today)}
      className={woodenClasses({ shape: 'round', size: 'sm' })}
    >
      {icon}
    </Link>
  );
}
