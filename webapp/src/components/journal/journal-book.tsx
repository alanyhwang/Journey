'use client';

import type { JournalDayView } from '@journey/backend/shared';
import { useEffect, useState } from 'react';

import { DecorLayer } from '@/components/decor/decor-layer';
import { useDecor } from '@/components/decor/decor-provider';
import { useBookMemory } from '@/components/providers/book-memory';
import { usePreferences } from '@/components/providers/preferences-provider';
import { formatShortDate } from '@/lib/format-date';

import { GratitudePage } from './gratitude-page';
import { ReframePage } from './reframe-page';

type Turn = { from: JournalDayView; dir: 'forward' | 'back' };

function emptyMessageFor(day: JournalDayView): string {
  return day.isToday
    ? 'A fresh page for today. What made you smile?'
    : `Write about ${formatShortDate(day.date, day.today)}?`;
}

function turnBetween(from: JournalDayView | null, to: JournalDayView, calm: boolean): Turn | null {
  if (!from || from.date === to.date || calm) return null;
  return { from, dir: to.date > from.date ? 'forward' : 'back' };
}

/**
 * The open book (plan §3.3). When the date changes, the page turns over the spine from the
 * previously shown spread to this one: forward turns the right page leftwards, back turns
 * the left page rightwards. With no previous spread the book simply opens. "Calm motion"
 * (or the OS reduce-motion setting) switches straight to the new page.
 */
export function JournalBook({ day }: { day: JournalDayView }) {
  const { recall, remember } = useBookMemory();
  const { reducedMotion, play } = usePreferences();
  const { items, decorating } = useDecor();
  const [opening] = useState(() => recall() === null);
  const [turn, setTurn] = useState<Turn | null>(() => turnBetween(recall(), day, reducedMotion));

  // If this component is reused for another date (no remount), turn from the last spread.
  const [shown, setShown] = useState(day);
  if (shown !== day) {
    if (shown.date !== day.date) setTurn(turnBetween(shown, day, reducedMotion));
    setShown(day);
  }

  // Remember the spread as it looks now, decorations included, to turn away from it later.
  useEffect(() => {
    remember({ ...day, decorations: items });
  }, [day, items, remember]);

  useEffect(() => {
    if (turn) play('page');
  }, [turn, play]);

  // While turning, the half not yet covered still shows the old spread.
  const left = turn?.dir === 'forward' ? turn.from : day;
  const right = turn?.dir === 'back' ? turn.from : day;
  const decorationsOf = (shown: JournalDayView) => (shown === day ? items : shown.decorations);

  return (
    <div
      data-decor-spread
      className={`relative grid min-h-0 flex-1 grid-cols-2 gap-1 px-2.5 pb-2.5 [perspective:4200px] ${
        opening ? 'book-open' : ''
      }`}
    >
      <div className="relative flex min-h-0 flex-col" inert={left !== day}>
        <div className="flex min-h-0 flex-1 flex-col" inert={decorating}>
          <GratitudePage
            key={`g-${left.date}`}
            date={left.date}
            entries={left.gratitude}
            emptyMessage={emptyMessageFor(left)}
          />
        </div>
        <DecorLayer side="left" items={decorationsOf(left)} live={left === day} />
      </div>
      <div className="relative flex min-h-0 flex-col" inert={right !== day}>
        <div className="flex min-h-0 flex-1 flex-col" inert={decorating}>
          <ReframePage key={`r-${right.date}`} date={right.date} entries={right.reframes} />
        </div>
        <DecorLayer side="right" items={decorationsOf(right)} live={right === day} />
      </div>

      {turn ? (
        <div
          key={`${turn.from.date}->${day.date}`}
          data-testid="page-turn"
          aria-hidden="true"
          inert
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setTurn(null);
          }}
          className={`page-turn absolute top-0 bottom-2.5 z-20 ${
            turn.dir === 'forward'
              ? 'page-turn-forward right-2.5 left-[calc(50%+2px)]'
              : 'page-turn-back right-[calc(50%+2px)] left-2.5'
          }`}
        >
          {turn.dir === 'forward' ? (
            <>
              <div className="page-face">
                <ReframePage date={turn.from.date} entries={turn.from.reframes} />
                <DecorLayer side="right" items={turn.from.decorations} />
              </div>
              <div className="page-face page-face-back">
                <GratitudePage
                  date={day.date}
                  entries={day.gratitude}
                  emptyMessage={emptyMessageFor(day)}
                />
                <DecorLayer side="left" items={items} />
              </div>
            </>
          ) : (
            <>
              <div className="page-face">
                <GratitudePage
                  date={turn.from.date}
                  entries={turn.from.gratitude}
                  emptyMessage={emptyMessageFor(turn.from)}
                />
                <DecorLayer side="left" items={turn.from.decorations} />
              </div>
              <div className="page-face page-face-back">
                <ReframePage date={day.date} entries={day.reframes} />
                <DecorLayer side="right" items={items} />
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
