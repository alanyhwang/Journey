'use client';

import type { DeletedEntry } from '@journey/backend/shared';
import { createContext, useCallback, useContext, useEffect, useState, useTransition } from 'react';

import { restoreEntryAction } from '@/app/journal/actions';

/** "Entry deleted · Undo" toast (plan §3.3). Holds the deleted entry's snapshot for ~8 s. */

type ShowUndo = (snapshot: DeletedEntry, message: string) => void;

const UndoContext = createContext<ShowUndo>(() => {});

export function useUndo(): ShowUndo {
  return useContext(UndoContext);
}

const VISIBLE_MS = 8000;

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{
    snapshot: DeletedEntry;
    message: string;
    key: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const show = useCallback<ShowUndo>((snapshot, message) => {
    setError(null);
    setToast({ snapshot, message, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const undo = () => {
    if (!toast) return;
    startTransition(async () => {
      const result = await restoreEntryAction(toast.snapshot);
      if (result.ok) setToast(null);
      else setError(result.error ?? 'Couldn’t undo.');
    });
  };

  return (
    <UndoContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center"
      >
        {toast ? (
          <div
            key={toast.key}
            role="status"
            className="pointer-events-auto flex items-center gap-4 rounded-hand border-2 border-ink bg-paper px-5 py-3 shadow-card"
          >
            <span className="font-hand text-xl">{error ?? toast.message}</span>
            <button
              data-sound="tick"
              type="button"
              onClick={undo}
              disabled={pending}
              className="cursor-pointer rounded-full bg-leaf-shadow px-4 py-1 font-bold text-meadow hover:bg-[#c5e2ad] disabled:opacity-60"
            >
              {pending ? 'Restoring…' : 'Undo'}
            </button>
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
}
