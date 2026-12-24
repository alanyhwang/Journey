'use client';

import type {
  DecorationPatch,
  DecorationView,
  DoodleStroke,
  JournalDayView,
  PageSide,
  PencilColor,
  PencilSize,
} from '@journey/backend/shared';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import type { NewDecoration } from '@/lib/decor/items';

import { useDecorationItems } from './use-decoration-items';
import { useDoodleHistory } from './use-doodle-history';

export type DecorTool = 'stickers' | 'washi' | 'pencil' | 'eraser';

export interface Pencil {
  color: PencilColor;
  size: PencilSize;
}

interface DecorContextValue {
  canDecorate: boolean;
  decorating: boolean;
  setDecorating: (on: boolean) => void;
  tool: DecorTool;
  setTool: (tool: DecorTool) => void;
  pencil: Pencil;
  setPencil: (pencil: Pencil) => void;
  items: DecorationView[];
  selectedId: string | null;
  freshlyStuckId: string | null;
  select: (id: string | null) => void;
  targetSide: PageSide;
  setTargetSide: (side: PageSide) => void;
  error: string | null;
  add: (item: NewDecoration) => void;
  change: (id: string, patch: DecorationPatch) => void;
  remove: (id: string) => void;
  toFront: (id: string) => void;
  toBack: (id: string) => void;
  strokesOf: (side: PageSide) => DoodleStroke[];
  commitStrokes: (side: PageSide, before: DoodleStroke[], after: DoodleStroke[]) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const DecorContext = createContext<DecorContextValue | null>(null);

export function useDecor(): DecorContextValue {
  const value = useContext(DecorContext);
  if (!value) throw new Error('useDecor must be used inside <DecorProvider>');
  return value;
}

export function useOptionalDecor(): DecorContextValue | null {
  return useContext(DecorContext);
}

export function DecorProvider({
  day,
  children,
}: {
  day: JournalDayView;
  children: React.ReactNode;
}) {
  const { play } = usePreferences();
  const {
    items,
    error,
    clearError,
    add: addItem,
    change,
    remove: removeItem,
    toFront,
    toBack,
    strokesOf,
    setStrokes,
  } = useDecorationItems(day);
  const { commitStrokes, undo, redo, clearHistory, canUndo, canRedo } =
    useDoodleHistory(setStrokes);

  const [decoratingRequested, setDecoratingRequested] = useState(false);
  const [tool, setCurrentTool] = useState<DecorTool>('stickers');
  const [pencil, setPencil] = useState<Pencil>({ color: 'graphite', size: 1 });
  const [selectedId, select] = useState<string | null>(null);
  const [freshlyStuckId, setFreshlyStuckId] = useState<string | null>(null);
  const [targetSide, setTargetSide] = useState<PageSide>('left');

  const [shownDate, setShownDate] = useState(day.date);
  if (shownDate !== day.date) {
    setShownDate(day.date);
    setDecoratingRequested(false);
    select(null);
    clearHistory();
  }

  const setDecorating = useCallback(
    (on: boolean) => {
      setDecoratingRequested(on);
      select(null);
      clearError();
      if (!on) clearHistory();
    },
    [clearError, clearHistory],
  );

  const setTool = useCallback((next: DecorTool) => {
    setCurrentTool(next);
    select(null);
  }, []);

  const add = useCallback(
    (item: NewDecoration) => {
      const id = addItem(item);
      select(id);
      setFreshlyStuckId(id);
      setTargetSide(item.side);
      play(item.kind === 'washi' ? 'tape' : 'thup');
    },
    [addItem, play],
  );

  const remove = useCallback(
    (id: string) => {
      removeItem(id);
      select((current) => (current === id ? null : current));
      play('thup');
    },
    [removeItem, play],
  );

  const canDecorate = day.exists;
  const decorating = decoratingRequested && canDecorate;

  const value = useMemo<DecorContextValue>(
    () => ({
      canDecorate,
      decorating,
      setDecorating,
      tool,
      setTool,
      pencil,
      setPencil,
      items,
      selectedId,
      freshlyStuckId,
      select,
      targetSide,
      setTargetSide,
      error,
      add,
      change,
      remove,
      toFront,
      toBack,
      strokesOf,
      commitStrokes,
      undo,
      redo,
      canUndo,
      canRedo,
    }),
    [
      canDecorate,
      decorating,
      setDecorating,
      tool,
      setTool,
      pencil,
      items,
      selectedId,
      freshlyStuckId,
      targetSide,
      error,
      add,
      change,
      remove,
      toFront,
      toBack,
      strokesOf,
      commitStrokes,
      undo,
      redo,
      canUndo,
      canRedo,
    ],
  );

  return <DecorContext.Provider value={value}>{children}</DecorContext.Provider>;
}
