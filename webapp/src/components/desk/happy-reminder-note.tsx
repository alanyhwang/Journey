'use client';

import type { HappyReminderView, IsoDate } from '@journey/backend/shared';
import Link from 'next/link';
import { useState } from 'react';

import { FeltFlower, FlowerRow } from '@/components/ui/felt-flower';
import { CloseIcon } from '@/components/ui/icons';
import { reminderHeadline } from '@/lib/welcome';

/**
 * The happy reminder (plan §3.8, D25): a past gratitude entry on a taped pixel note in the
 * sidebar. Only one note shows at a time: without a reminder (or once it's dismissed) the
 * `fallback` (the welcome note) takes its place. The reminder is picked when the app opens
 * and stays the same until it's dismissed or the app is opened again (later refreshes of
 * the desk don't swap it). Clicking through opens that day in the journal.
 */
export function HappyReminderNote({
  reminder: picked,
  today,
  fallback = null,
}: {
  /** null when there is nothing to remind of. */
  reminder: HappyReminderView | null;
  today: IsoDate;
  /** Shown instead when there is no reminder or it was dismissed (the welcome note). */
  fallback?: React.ReactNode;
}) {
  // Whatever was picked at app open (including nothing) stays for this visit.
  const [reminder] = useState(picked);
  const [dismissed, setDismissed] = useState(false);
  if (!reminder || dismissed) return fallback;

  return (
    <aside
      aria-label="Happy reminder"
      className="px-frame relative m-1 mt-4 bg-[#fff7e0] px-4 pt-4 pb-2"
    >
      <div
        aria-hidden="true"
        className="absolute -top-3 left-1/2 h-5 w-20 -translate-x-1/2 bg-[rgb(229_140_138/0.75)] [background-image:linear-gradient(90deg,rgb(255_251_240/0.6)_0_4px,transparent_4px_8px)] [background-size:8px_100%]"
      />
      <button
        data-sound="tick"
        type="button"
        aria-label="Dismiss reminder"
        onClick={() => setDismissed(true)}
        className="absolute top-1.5 right-1.5 cursor-pointer p-1 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
      >
        <CloseIcon scale={1} />
      </button>
      <p className="flex items-center gap-2 pr-4 font-display text-sm leading-tight font-bold text-[#b4472f]">
        <FeltFlower on size={18} />
        {reminderHeadline(reminder, today)}
      </p>
      <blockquote className="mt-2 font-hand text-2xl leading-[22px] whitespace-pre-wrap">
        “{reminder.body}”
      </blockquote>
      <div className="mt-2 flex items-center justify-between gap-3">
        <FlowerRow value={reminder.moodRating} size={14} />
        <Link
          data-sound="tick"
          href={`/journal/${reminder.date}`}
          className="ml-auto px-2 py-0.5 text-sm font-bold text-meadow hover:bg-leaf-shadow"
        >
          Open that day →
        </Link>
      </div>
    </aside>
  );
}
