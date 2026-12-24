import type { DecorationView, JournalDayView, PageSide } from '@journey/backend/shared';

import { DecorLayer } from '@/components/decor/decor-layer';

import { DayPage } from './day-page';
import type { Turn } from './use-page-turn';

export function TurningPage({
  turn,
  day,
  decorations,
  onFinished,
}: {
  turn: Turn;
  day: JournalDayView;
  decorations: DecorationView[];
  onFinished: () => void;
}) {
  const forward = turn.dir === 'forward';
  const front: PageSide = forward ? 'right' : 'left';
  const back: PageSide = forward ? 'left' : 'right';

  return (
    <div
      data-testid="page-turn"
      aria-hidden="true"
      inert
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onFinished();
      }}
      className={`page-turn absolute top-0 bottom-2.5 z-20 ${
        forward
          ? 'page-turn-forward right-2.5 left-[calc(50%+2px)]'
          : 'page-turn-back right-[calc(50%+2px)] left-2.5'
      }`}
    >
      <div className="page-face">
        <DayPage side={front} day={turn.from} />
        <DecorLayer side={front} items={turn.from.decorations} />
      </div>
      <div className="page-face page-face-back">
        <DayPage side={back} day={day} />
        <DecorLayer side={back} items={decorations} />
      </div>
    </div>
  );
}
