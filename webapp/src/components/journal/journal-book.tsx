'use client';

import type { JournalDayView } from '@journey/backend/shared';
import { useEffect, useState } from 'react';

import { useBookMemory } from '@/components/providers/book-memory';
import { usePreferences } from '@/components/providers/preferences-provider';
import { useSceneDim, useSceneFocus } from '@/components/scene/scene-provider';
import { formatShortDate } from '@/lib/format-date';
import { positionOfDate } from '@/lib/scene/position';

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
  // Behind the open book the meadow shows this day's season, dimmed and slowed (plan §4).
  useSceneFocus(positionOfDate(day.date));
  useSceneDim(true);
  const [opening] = useState(() => recall() === null);
  const [turn, setTurn] = useState<Turn | null>(() => turnBetween(recall(), day, reducedMotion));

  // If this component is reused for another date (no remount), turn from the last spread.
  const [shown, setShown] = useState(day);
  if (shown !== day) {
    if (shown.date !== day.date) setTurn(turnBetween(shown, day, reducedMotion));
    setShown(day);
  }

  useEffect(() => {
    remember(day);
  }, [day, remember]);

  useEffect(() => {
    if (turn) play('page');
  }, [turn, play]);

  // While turning, the half not yet covered still shows the old spread.
  const left = turn?.dir === 'forward' ? turn.from : day;
  const right = turn?.dir === 'back' ? turn.from : day;

  return (
    <div
      className={`relative grid min-h-0 flex-1 grid-cols-2 rounded-[26px] border-[3px] border-walnut-dark bg-wood-dark p-3.5 shadow-[0_10px_24px_rgb(74_53_39/0.3)] [perspective:4200px] ${
        opening ? 'book-open' : ''
      }`}
    >
      <div className="flex min-h-0 flex-col" inert={left !== day}>
        <GratitudePage
          key={`g-${left.date}`}
          date={left.date}
          entries={left.gratitude}
          emptyMessage={emptyMessageFor(left)}
        />
      </div>
      <div className="flex min-h-0 flex-col" inert={right !== day}>
        <ReframePage key={`r-${right.date}`} date={right.date} entries={right.reframes} />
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
          className={`page-turn absolute top-3.5 bottom-3.5 z-20 ${
            turn.dir === 'forward'
              ? 'page-turn-forward right-3.5 left-1/2'
              : 'page-turn-back right-1/2 left-3.5'
          }`}
        >
          {turn.dir === 'forward' ? (
            <>
              <div className="page-face">
                <ReframePage date={turn.from.date} entries={turn.from.reframes} />
              </div>
              <div className="page-face page-face-back">
                <GratitudePage
                  date={day.date}
                  entries={day.gratitude}
                  emptyMessage={emptyMessageFor(day)}
                />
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
              </div>
              <div className="page-face page-face-back">
                <ReframePage date={day.date} entries={day.reframes} />
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
