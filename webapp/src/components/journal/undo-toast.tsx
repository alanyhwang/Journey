'use client';

import type { DeletedEntry } from '@journey/backend/shared';
import { createContext, useContext } from 'react';

import { useUndoToast } from './use-undo-toast';

type ShowUndo = (snapshot: DeletedEntry, message: string) => void;

const UndoContext = createContext<ShowUndo>(() => {});

export function useUndo(): ShowUndo {
  return useContext(UndoContext);
}

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const { toast, error, pending, show, undo } = useUndoToast();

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
            className="px-frame px-paper pointer-events-auto flex items-center gap-4 px-5 py-2.5"
          >
            <span className="font-hand text-2xl">{error ?? toast.message}</span>
            <button
              data-sound="tick"
              type="button"
              onClick={undo}
              disabled={pending}
              className="px-frame px-frame-sm px-flat px-leaf m-1 cursor-pointer px-4 py-1 font-bold disabled:opacity-60"
            >
              {pending ? 'Restoring…' : 'Undo'}
            </button>
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
}
