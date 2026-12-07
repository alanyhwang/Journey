'use client';

import type { JournalDayView } from '@journey/backend/shared';
import { createContext, useContext, useMemo, useRef } from 'react';

/**
 * Remembers the last journal spread shown, across navigations (it lives in the root
 * layout). When a new date opens, the book turns from that spread to the new one in the
 * right direction — including when you arrive from the calendar (plan §2, §3.3).
 */
interface BookMemory {
  /** The spread shown before this one, or null on the first visit. */
  recall: () => JournalDayView | null;
  remember: (day: JournalDayView) => void;
}

const BookMemoryContext = createContext<BookMemory | null>(null);

export function BookMemoryProvider({ children }: { children: React.ReactNode }) {
  const last = useRef<JournalDayView | null>(null);
  const memory = useMemo<BookMemory>(
    () => ({
      recall: () => last.current,
      remember: (day) => {
        last.current = day;
      },
    }),
    [],
  );
  return <BookMemoryContext.Provider value={memory}>{children}</BookMemoryContext.Provider>;
}

export function useBookMemory(): BookMemory {
  const value = useContext(BookMemoryContext);
  if (!value) throw new Error('useBookMemory must be used inside <BookMemoryProvider>');
  return value;
}
