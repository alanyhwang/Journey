'use client';

import type { JournalDayView } from '@journey/backend/shared';
import { createContext, useContext, useMemo, useRef } from 'react';

interface BookMemory {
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
