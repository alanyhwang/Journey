import { monthOf, type JournalDayView } from '@journey/backend/shared';

import { DecorProvider } from '@/components/decor/decor-provider';
import { DecorToggle, DecorTray } from '@/components/decor/decor-tray';
import { GripIcon } from '@/components/ui/icons';
import { NavArrow, type NavDestination } from '@/components/ui/nav-arrow';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { formatLongDate, formatShortDate, relativeDay } from '@/lib/format-date';

import { JournalBook } from './journal-book';
import { TodayBookmark } from './today-bookmark';

function writtenDay(
  which: 'Previous' | 'Next',
  date: string | null,
  today: string,
): NavDestination | null {
  if (!date) return null;
  const title = formatShortDate(date, today);
  return { href: `/journal/${date}`, label: `${which} written day: ${title}`, title };
}

function destinationAfter(day: JournalDayView): NavDestination | null {
  const month = monthOf(day.date);
  const endsMonth = day.exists && (!day.nextDate || monthOf(day.nextDate) !== month);
  if (!endsMonth) return writtenDay('Next', day.nextDate, day.today);
  const [monthName] = formatMonthTitle(month).split(' ');
  return { href: `/recap/${month}`, label: `${monthName} in review` };
}

export function JournalView({ day }: { day: JournalDayView }) {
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
            <NavArrow
              direction="previous"
              to={writtenDay('Previous', day.previousDate, day.today)}
            />
            <div className="px-frame px-frame-sm m-1 flex min-w-[300px] flex-col items-center bg-paper px-4 py-1 [--drop:transparent]">
              <h1 className="font-display text-xl leading-tight font-bold text-ink">
                {formatLongDate(day.date, day.today)}
              </h1>
              <p className="text-[11px] leading-tight font-bold tracking-[0.14em] text-ink-soft uppercase">
                {relativeDay(day.date, day.today)}
              </p>
            </div>
            <NavArrow direction="next" to={destinationAfter(day)} />
          </nav>

          <div className="flex items-center gap-1 justify-self-end">
            <DecorToggle />
            {day.isToday ? null : <TodayBookmark today={day.today} />}
          </div>
        </header>

        <JournalBook day={day} />
      </div>
      <DecorTray />
    </DecorProvider>
  );
}
