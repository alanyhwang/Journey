import type {
  DecorationPatch,
  DecorationView,
  DoodleStroke,
  JournalDayView,
  PageSide,
} from '@journey/backend/shared';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  addDecorationAction,
  removeDecorationAction,
  saveDoodleAction,
  updateDecorationAction,
} from '@/app/actions/decorations';
import {
  doodleOn,
  isUnsavedDoodle,
  placeNew,
  sortByZ,
  topZ,
  withStrokes,
  type NewDecoration,
} from '@/lib/decor/items';

const DOODLE_SAVE_DELAY_MS = 500;

export function useDecorationItems(day: JournalDayView) {
  const { date, decorations } = day;
  const router = useRouter();
  const [items, setItems] = useState<DecorationView[]>(decorations);
  const [error, setError] = useState<string | null>(null);

  const [serverItems, setServerItems] = useState(decorations);
  if (serverItems !== decorations) {
    setServerItems(decorations);
    setItems(decorations);
  }

  const latestItems = useRef(items);
  useEffect(() => {
    latestItems.current = items;
  }, [items]);

  const reloadAfterFailure = useCallback(
    (message: string) => {
      setError(message);
      router.refresh();
    },
    [router],
  );

  const clearError = useCallback(() => setError(null), []);

  const pendingSaves = useRef(new Map<string, Promise<unknown>>());
  const afterPendingSave = useCallback(
    (id: string, save: () => Promise<{ ok: true } | { ok: false; error: string }>) => {
      const previous = pendingSaves.current.get(id) ?? Promise.resolve();
      const next = previous.then(save).then((result) => {
        if (!result.ok) reloadAfterFailure(result.error);
      });
      pendingSaves.current.set(id, next);
    },
    [reloadAfterFailure],
  );

  const add = useCallback(
    (input: NewDecoration): string => {
      const item = placeNew(input, crypto.randomUUID(), topZ(latestItems.current), Math.random);
      setItems((current) => sortByZ([...current, item]));
      setError(null);
      void addDecorationAction(date, item).then((result) => {
        if (!result.ok) reloadAfterFailure(result.error);
      });
      return item.id;
    },
    [date, reloadAfterFailure],
  );

  const change = useCallback(
    (id: string, patch: DecorationPatch) => {
      setItems((current) =>
        sortByZ(current.map((d) => (d.id === id ? ({ ...d, ...patch } as DecorationView) : d))),
      );
      afterPendingSave(id, () => updateDecorationAction(id, patch));
    },
    [afterPendingSave],
  );

  const remove = useCallback(
    (id: string) => {
      setItems((current) => current.filter((d) => d.id !== id));
      afterPendingSave(id, () => removeDecorationAction(id));
    },
    [afterPendingSave],
  );

  const toFront = useCallback(
    (id: string) => change(id, { z: topZ(latestItems.current) }),
    [change],
  );

  const toBack = useCallback(
    (id: string) => {
      const others = latestItems.current.filter((d) => d.id !== id && !isUnsavedDoodle(d.id));
      for (const other of others) change(other.id, { z: other.z + 1 });
      change(id, { z: 0 });
    },
    [change],
  );

  const strokesOf = useCallback((side: PageSide) => doodleOn(items, side)?.strokes ?? [], [items]);

  const doodleTimers = useRef(new Map<PageSide, ReturnType<typeof setTimeout>>());
  const saveDoodle = useCallback(
    async (side: PageSide) => {
      const strokes = doodleOn(latestItems.current, side)?.strokes ?? [];
      const result = await saveDoodleAction(date, { side, strokes });
      if (!result.ok) return reloadAfterFailure(result.error);
      const stored = result.decoration;
      if (!stored) return;
      setItems((current) =>
        current.map((d) =>
          d.kind === 'doodle' && d.side === side ? { ...d, id: stored.id, z: stored.z } : d,
        ),
      );
    },
    [date, reloadAfterFailure],
  );

  const setStrokes = useCallback(
    (side: PageSide, strokes: DoodleStroke[]) => {
      setItems((current) => withStrokes(current, side, strokes));
      clearTimeout(doodleTimers.current.get(side));
      doodleTimers.current.set(
        side,
        setTimeout(() => void saveDoodle(side), DOODLE_SAVE_DELAY_MS),
      );
    },
    [saveDoodle],
  );

  return {
    items,
    error,
    clearError,
    add,
    change,
    remove,
    toFront,
    toBack,
    strokesOf,
    setStrokes,
  };
}
