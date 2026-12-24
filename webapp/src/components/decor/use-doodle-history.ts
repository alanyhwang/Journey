import type { DoodleStroke, PageSide } from '@journey/backend/shared';
import { useCallback, useState } from 'react';

interface DoodleStep {
  side: PageSide;
  before: DoodleStroke[];
  after: DoodleStroke[];
}

interface DoodleHistory {
  undo: DoodleStep[];
  redo: DoodleStep[];
}

const EMPTY_HISTORY: DoodleHistory = { undo: [], redo: [] };

export function useDoodleHistory(setStrokes: (side: PageSide, strokes: DoodleStroke[]) => void) {
  const [history, setHistory] = useState(EMPTY_HISTORY);

  const commitStrokes = useCallback(
    (side: PageSide, before: DoodleStroke[], after: DoodleStroke[]) => {
      setStrokes(side, after);
      setHistory((h) => ({ undo: [...h.undo, { side, before, after }], redo: [] }));
    },
    [setStrokes],
  );

  const undo = useCallback(() => {
    const step = history.undo.at(-1);
    if (!step) return;
    setHistory((h) => ({ undo: h.undo.slice(0, -1), redo: [...h.redo, step] }));
    setStrokes(step.side, step.before);
  }, [history, setStrokes]);

  const redo = useCallback(() => {
    const step = history.redo.at(-1);
    if (!step) return;
    setHistory((h) => ({ undo: [...h.undo, step], redo: h.redo.slice(0, -1) }));
    setStrokes(step.side, step.after);
  }, [history, setStrokes]);

  const clearHistory = useCallback(() => setHistory(EMPTY_HISTORY), []);

  return {
    commitStrokes,
    undo,
    redo,
    clearHistory,
    canUndo: history.undo.length > 0,
    canRedo: history.redo.length > 0,
  };
}
