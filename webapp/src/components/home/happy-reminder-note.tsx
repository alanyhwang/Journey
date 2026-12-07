import type { HappyReminderView, IsoDate } from '@journey/backend/shared';
import Link from 'next/link';

import { FeltFlower, FlowerRow } from '@/components/ui/felt-flower';
import { reminderHeadline } from '@/lib/welcome';

/**
 * The happy reminder (plan §3.8, D25): a past gratitude entry on a taped paper note,
 * shown only on the welcome screen. Clicking through opens that day in the journal.
 */
export function HappyReminderNote({
  reminder,
  today,
}: {
  reminder: HappyReminderView;
  today: IsoDate;
}) {
  return (
    <aside
      aria-label="Happy reminder"
      className="relative mt-3 rotate-[-1.2deg] rounded-md border-[1.5px] border-[#cdbd9c] bg-page bg-grain px-6 pt-6 pb-4 shadow-card"
    >
      <div
        aria-hidden="true"
        className="absolute -top-3 left-1/3 h-7 w-28 -rotate-3 bg-[rgb(229_140_138/0.62)] [background-image:radial-gradient(circle,rgb(255_251_240/0.95)_2.5px,transparent_3px)] [background-size:12px_12px] [clip-path:polygon(0_0,100%_0,97%_25%,100%_50%,97%_75%,100%_100%,0_100%,3%_75%,0_50%,3%_25%)]"
      />
      <p className="flex items-center gap-2 font-note text-xl text-[#b4472f]">
        <FeltFlower on size={26} />
        {reminderHeadline(reminder, today)}
      </p>
      <blockquote className="mt-2 font-hand text-2xl leading-snug whitespace-pre-wrap">
        “{reminder.body}”
      </blockquote>
      <div className="mt-3 flex items-center justify-between gap-3">
        <FlowerRow value={reminder.moodRating} size={18} />
        <Link
          data-sound="tick"
          href={`/journal/${reminder.date}`}
          className="ml-auto rounded-full px-2 py-0.5 text-sm font-bold text-meadow hover:bg-leaf-shadow"
        >
          Open that day →
        </Link>
      </div>
    </aside>
  );
}
