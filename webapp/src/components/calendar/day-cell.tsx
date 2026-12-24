import type { CalendarDay, IsoDate } from '@journey/backend/shared';
import Link from 'next/link';

import { FeltFlower } from '@/components/ui/felt-flower';
import { moodColor } from '@/lib/calendar-grid';
import { countNoun } from '@/lib/count-noun';
import { formatLongDate } from '@/lib/format-date';

export function DayCell({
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
    ? `${formatLongDate(date, today)}: ${countNoun(entries, 'entry', 'entries')}${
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
          ? 'bg-sunshine text-ink shadow-[inset_0_0_0_3px_#3a2a1e]'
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
