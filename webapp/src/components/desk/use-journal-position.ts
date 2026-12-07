'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

/** How far the journal has been dragged from its usual spot, in CSS pixels. */
export interface Offset {
  x: number;
  y: number;
}

export const HOME: Offset = { x: 0, y: 0 };

const KEY = 'journey.journal-offset';
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener('storage', onChange); // other tabs
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): Offset {
  if (!raw) return HOME;
  try {
    const v = JSON.parse(raw) as Partial<Offset>;
    if (Number.isFinite(v.x) && Number.isFinite(v.y)) return { x: v.x as number, y: v.y as number };
  } catch {
    // ignore a damaged value
  }
  return HOME;
}

/**
 * Where the journal sits, remembered in this browser (it's a per-screen arrangement, not
 * journal data). The server always renders the usual spot; the saved one applies right
 * after hydration.
 */
export function useJournalPosition(): [Offset, (offset: Offset) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const offset = useMemo(() => parse(raw), [raw]);
  const save = useCallback((next: Offset) => {
    try {
      if (next.x === 0 && next.y === 0) localStorage.removeItem(KEY);
      else
        localStorage.setItem(KEY, JSON.stringify({ x: Math.round(next.x), y: Math.round(next.y) }));
    } catch {
      // storage unavailable: the position just won't be remembered
    }
    for (const notify of listeners) notify();
  }, []);
  return [offset, save];
}
