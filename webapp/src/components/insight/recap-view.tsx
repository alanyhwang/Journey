import type { MonthRecap } from '@journey/backend/shared';

import { JournalPage } from '@/components/journal/journal-page';
import { TodayBookmark } from '@/components/journal/today-bookmark';
import { ScrollIcon, SparkleIcon } from '@/components/ui/icons';
import { NavArrow } from '@/components/ui/nav-arrow';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { formatShortDate } from '@/lib/format-date';
import type { Hemisphere } from '@/lib/season';

import { MonthFlowers } from './month-flowers';
import { MonthHighlights } from './month-highlights';

export function RecapView({ recap, hemisphere }: { recap: MonthRecap; hemisphere: Hemisphere }) {
  const monthTitle = formatMonthTitle(recap.month);
  const monthName = monthTitle.split(' ')[0] ?? monthTitle;
  const dayLink = (date: string | null, description: string) =>
    date
      ? {
          href: `/journal/${date}`,
          label: `${description}: ${formatShortDate(date, recap.today)}`,
        }
      : null;

  return (
    <div className="px-frame m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col bg-walnut [--hi:#8e5a33] [--lo:#3f2614]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-2.5 py-2">
        <span />
        <nav aria-label="Journal pages" className="flex items-center gap-2">
          <NavArrow direction="previous" to={dayLink(recap.lastDate, `Last day of ${monthName}`)} />
          <div className="px-frame px-frame-sm m-1 flex min-w-[300px] flex-col items-center bg-paper px-4 py-1 [--drop:transparent]">
            <h1 className="flex items-center gap-2 font-display text-xl leading-tight font-bold text-ink">
              <ScrollIcon /> {recap.current ? `${monthName} so far…` : `${monthName} in review`}
            </h1>
            <p className="text-[11px] leading-tight font-bold tracking-[0.14em] text-ink-soft uppercase">
              {monthTitle} · month in review
            </p>
          </div>
          <NavArrow direction="next" to={dayLink(recap.nextDate, 'Next written day')} />
        </nav>
        <div className="justify-self-end">
          <TodayBookmark today={recap.today} />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-1 px-2.5 pb-2.5">
        <div className="flex min-h-0 flex-col">
          <JournalPage side="left" title="The month in flowers" icon={<ScrollIcon />}>
            <MonthFlowers recap={recap} monthName={monthName} hemisphere={hemisphere} />
          </JournalPage>
        </div>
        <div className="flex min-h-0 flex-col">
          <JournalPage side="right" title="What stood out" icon={<SparkleIcon />}>
            <MonthHighlights recap={recap} />
          </JournalPage>
        </div>
      </div>
    </div>
  );
}
