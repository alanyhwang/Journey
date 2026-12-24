import type { DeletedEntry } from '@journey/backend/shared';
import { useCallback, useEffect, useState, useTransition } from 'react';

import { restoreEntryAction } from '@/app/actions/journal';

const VISIBLE_MS = 8000;

interface UndoToast {
  snapshot: DeletedEntry;
  message: string;
  key: number;
}

export function useUndoToast() {
  const [toast, setToast] = useState<UndoToast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const show = useCallback((snapshot: DeletedEntry, message: string) => {
    setError(null);
    setToast({ snapshot, message, key: Date.now() });
  }, []);

  const undo = () => {
    if (!toast) return;
    startTransition(async () => {
      const result = await restoreEntryAction(toast.snapshot);
      if (result.ok) setToast(null);
      else setError(result.error ?? 'Couldn’t undo.');
    });
  };

  return { toast, error, pending, show, undo };
}
