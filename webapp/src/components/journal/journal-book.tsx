'use client';

import type { DecorationView, JournalDayView, PageSide } from '@journey/backend/shared';

import { DecorLayer } from '@/components/decor/decor-layer';
import { useDecor } from '@/components/decor/decor-provider';

import { DayPage } from './day-page';
import { TurningPage } from './turning-page';
import { usePageTurn } from './use-page-turn';

export function JournalBook({ day }: { day: JournalDayView }) {
  const { items, decorating } = useDecor();
  const { opening, turn, finishTurn } = usePageTurn(day, items);

  const leftDay = turn?.dir === 'forward' ? turn.from : day;
  const rightDay = turn?.dir === 'back' ? turn.from : day;
  const halfOf = (side: PageSide, shown: JournalDayView) => (
    <BookHalf
      side={side}
      day={shown}
      live={shown === day}
      decorating={decorating}
      decorations={shown === day ? items : shown.decorations}
    />
  );

  return (
    <div
      data-decor-spread
      className={`relative grid min-h-0 flex-1 grid-cols-2 gap-1 px-2.5 pb-2.5 [perspective:4200px] ${
        opening ? 'book-open' : ''
      }`}
    >
      {halfOf('left', leftDay)}
      {halfOf('right', rightDay)}
      {turn ? (
        <TurningPage
          key={`${turn.from.date}->${day.date}`}
          turn={turn}
          day={day}
          decorations={items}
          onFinished={finishTurn}
        />
      ) : null}
    </div>
  );
}

function BookHalf({
  side,
  day,
  live,
  decorating,
  decorations,
}: {
  side: PageSide;
  day: JournalDayView;
  live: boolean;
  decorating: boolean;
  decorations: DecorationView[];
}) {
  return (
    <div className="relative flex min-h-0 flex-col" inert={!live}>
      <div className="flex min-h-0 flex-1 flex-col" inert={decorating}>
        <DayPage key={day.date} side={side} day={day} />
      </div>
      <DecorLayer side={side} items={decorations} live={live} />
    </div>
  );
}
