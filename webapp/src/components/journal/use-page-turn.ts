import type { DecorationView, JournalDayView } from '@journey/backend/shared';
import { useEffect, useState } from 'react';

import { useBookMemory } from '@/components/providers/book-memory';
import { usePreferences } from '@/components/providers/preferences-provider';

export type Turn = { from: JournalDayView; dir: 'forward' | 'back' };

function turnBetween(from: JournalDayView | null, to: JournalDayView, calm: boolean): Turn | null {
  if (!from || from.date === to.date || calm) return null;
  return { from, dir: to.date > from.date ? 'forward' : 'back' };
}

export function usePageTurn(day: JournalDayView, decorations: DecorationView[]) {
  const { recall, remember } = useBookMemory();
  const { reducedMotion, play } = usePreferences();
  const [opening] = useState(() => recall() === null);
  const [turn, setTurn] = useState<Turn | null>(() => turnBetween(recall(), day, reducedMotion));

  const [shown, setShown] = useState(day);
  if (shown !== day) {
    if (shown.date !== day.date) setTurn(turnBetween(shown, day, reducedMotion));
    setShown(day);
  }

  useEffect(() => {
    remember({ ...day, decorations });
  }, [day, decorations, remember]);

  useEffect(() => {
    if (turn) play('page');
  }, [turn, play]);

  return { opening, turn, finishTurn: () => setTurn(null) };
}
