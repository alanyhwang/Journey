import type { JournalDayView, PageSide } from '@journey/backend/shared';

import { formatShortDate } from '@/lib/format-date';

import { GratitudePage } from './gratitude-page';
import { ReframePage } from './reframe-page';

function emptyMessageFor(day: JournalDayView): string {
  return day.isToday
    ? 'A fresh page for today. What made you smile?'
    : `Write about ${formatShortDate(day.date, day.today)}?`;
}

export function DayPage({ side, day }: { side: PageSide; day: JournalDayView }) {
  return side === 'left' ? (
    <GratitudePage date={day.date} entries={day.gratitude} emptyMessage={emptyMessageFor(day)} />
  ) : (
    <ReframePage date={day.date} entries={day.reframes} />
  );
}
