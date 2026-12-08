'use client';

import type {
  DecorationPatch,
  DecorationView,
  DoodleStroke,
  JournalDayView,
  PageSide,
  PencilColor,
  PencilSize,
  StickerSlug,
  WashiSlug,
} from '@journey/backend/shared';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  addDecorationAction,
  removeDecorationAction,
  saveDoodleAction,
  updateDecorationAction,
} from '@/app/actions/decorations';
import { usePreferences } from '@/components/providers/preferences-provider';

/**
 * Decorate mode (plan §3.5–3.6). Holds the open page's stickers, washi tape and doodles,
 * shows every change at once and saves it in the background. While decorating, the page
 * itself is locked (no flipping or typing) and the decorate drawer replaces the calendar.
 */

export type DecorTool = 'stickers' | 'washi' | 'pencil' | 'eraser';
type Doodle = Extract<DecorationView, { kind: 'doodle' }>;
type Placed = Exclude<DecorationView, { kind: 'doodle' }>;

interface DoodleStep {
  side: PageSide;
  before: DoodleStroke[];
  after: DoodleStroke[];
}

interface DecorContextValue {
  date: string;
  /** The page can be decorated (it holds entries). */
  canDecorate: boolean;
  decorating: boolean;
  setDecorating: (on: boolean) => void;
  tool: DecorTool;
  setTool: (tool: DecorTool) => void;
  pencil: { color: PencilColor; size: PencilSize };
  setPencil: (pencil: { color: PencilColor; size: PencilSize }) => void;
  items: DecorationView[];
  selectedId: string | null;
  /** The item just stuck on (it plays the peel-and-stick animation). */
  freshId: string | null;
  select: (id: string | null) => void;
  /** Which page "add" puts things on, when they're clicked rather than dragged. */
  targetSide: PageSide;
  setTargetSide: (side: PageSide) => void;
  error: string | null;
  add: (
    item:
      | { kind: 'sticker'; slug: StickerSlug; side: PageSide; x: number; y: number }
      | { kind: 'washi'; slug: WashiSlug; side: PageSide; x: number; y: number },
  ) => void;
  /** Changes an item on screen; `save` also stores it (leave it off while dragging). */
  change: (id: string, patch: DecorationPatch, save?: boolean) => void;
  remove: (id: string) => void;
  toFront: (id: string) => void;
  toBack: (id: string) => void;
  strokesOf: (side: PageSide) => DoodleStroke[];
  /** Shows strokes while drawing; `commit` records an undo step and saves. */
  drawStrokes: (
    side: PageSide,
    strokes: DoodleStroke[],
    commit?: { before: DoodleStroke[] },
  ) => void;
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

/** Like useDecor, but null outside a provider (for read-only pages). */
export function useOptionalDecor(): DecorContextValue | null {
  return useContext(DecorContext);
}

const DOODLE_SAVE_MS = 500;
const localDoodleId = (side: PageSide) => `doodle-${side}`;
const topZ = (items: DecorationView[]) => items.reduce((z, d) => Math.max(z, d.z), -1) + 1;
const sortByZ = (items: DecorationView[]) => [...items].sort((a, b) => a.z - b.z);

const DEFAULTS = {
  sticker: { rotation: 0, scale: 1 },
  washi: { rotation: 0, length: 42 },
};

const doodleOf = (list: DecorationView[], side: PageSide) =>
  list.find((d): d is Doodle => d.kind === 'doodle' && d.side === side);

/** A slight random tilt, so freshly placed things look hand-stuck. */
const tilt = () => Math.round((Math.random() * 2 - 1) * 8);

export function DecorProvider({
  day,
  children,
}: {
  day: JournalDayView;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { play } = usePreferences();
  const [items, setItems] = useState<DecorationView[]>(day.decorations);
  const [decorating, setDecoratingState] = useState(false);
  const [tool, setTool] = useState<DecorTool>('stickers');
  const [pencil, setPencil] = useState<{ color: PencilColor; size: PencilSize }>({
    color: 'graphite',
    size: 1,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [targetSide, setTargetSide] = useState<PageSide>('left');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ undo: DoodleStep[]; redo: DoodleStep[] }>({
    undo: [],
    redo: [],
  });

  // New server data (another day, or a refresh) replaces the local copy.
  const [source, setSource] = useState(day.decorations);
  const [shownDate, setShownDate] = useState(day.date);
  if (source !== day.decorations) {
    setSource(day.decorations);
    setItems(day.decorations);
  }
  if (shownDate !== day.date) {
    setShownDate(day.date);
    setDecoratingState(false);
    setSelectedId(null);
    setHistory({ undo: [], redo: [] });
  }

  const canDecorate = day.exists;
  const date = day.date;

  // Latest items for event handlers (saves read the newest strokes).
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const failed = useCallback(
    (message: string) => {
      setError(message);
      router.refresh(); // reload what's really saved
    },
    [router],
  );

  // ── stickers & washi ──────────────────────────────────────────────────────

  const add = useCallback<DecorContextValue['add']>(
    (input) => {
      const id = crypto.randomUUID();
      const z = topZ(itemsRef.current);
      const item: Placed =
        input.kind === 'sticker'
          ? { id, z, ...DEFAULTS.sticker, rotation: tilt(), ...input }
          : { id, z, ...DEFAULTS.washi, rotation: tilt() / 2, ...input };
      setItems((list) => sortByZ([...list, item]));
      setSelectedId(id);
      setFreshId(id);
      setTargetSide(input.side);
      setError(null);
      play(input.kind === 'washi' ? 'tape' : 'thup');
      const { side, x, y, rotation } = item;
      const request =
        item.kind === 'sticker'
          ? {
              id,
              kind: 'sticker' as const,
              slug: item.slug,
              side,
              x,
              y,
              rotation,
              z,
              scale: item.scale,
            }
          : {
              id,
              kind: 'washi' as const,
              slug: item.slug,
              side,
              x,
              y,
              rotation,
              z,
              length: item.length,
            };
      void addDecorationAction(date, request).then((result) => {
        if (!result.ok) failed(result.error);
      });
    },
    [date, failed, play],
  );

  // Saves of one item are chained, so a later change can't land before an earlier one.
  const saving = useRef(new Map<string, Promise<unknown>>());
  const persist = useCallback(
    (id: string, patch: DecorationPatch) => {
      const previous = saving.current.get(id) ?? Promise.resolve();
      const next = previous.then(() =>
        updateDecorationAction(id, patch).then((result) => {
          if (!result.ok) failed(result.error);
        }),
      );
      saving.current.set(id, next);
    },
    [failed],
  );

  const change = useCallback<DecorContextValue['change']>(
    (id, patch, save = true) => {
      setItems((list) =>
        sortByZ(list.map((d) => (d.id === id ? ({ ...d, ...patch } as DecorationView) : d))),
      );
      if (save) persist(id, patch);
    },
    [persist],
  );

  const remove = useCallback(
    (id: string) => {
      setItems((list) => list.filter((d) => d.id !== id));
      setSelectedId((current) => (current === id ? null : current));
      play('thup');
      const previous = saving.current.get(id) ?? Promise.resolve();
      void previous.then(() =>
        removeDecorationAction(id).then((result) => {
          if (!result.ok) failed(result.error);
        }),
      );
    },
    [failed, play],
  );

  const toFront = useCallback((id: string) => change(id, { z: topZ(itemsRef.current) }), [change]);
  const toBack = useCallback(
    (id: string) => {
      const others = itemsRef.current.filter((d) => d.id !== id);
      // Make room at the bottom by lifting everything else one step.
      const lifted = others.map((d) => ({ id: d.id, z: d.z + 1 }));
      for (const { id: other, z } of lifted) {
        if (!other.startsWith('doodle-')) change(other, { z });
      }
      change(id, { z: 0 });
    },
    [change],
  );

  // ── doodles ───────────────────────────────────────────────────────────────

  const strokesOf = useCallback((side: PageSide) => doodleOf(items, side)?.strokes ?? [], [items]);

  const doodleTimers = useRef(new Map<PageSide, ReturnType<typeof setTimeout>>());
  const scheduleDoodleSave = useCallback(
    (side: PageSide) => {
      clearTimeout(doodleTimers.current.get(side));
      doodleTimers.current.set(
        side,
        setTimeout(() => {
          const strokes = doodleOf(itemsRef.current, side)?.strokes ?? [];
          void saveDoodleAction(date, { side, strokes }).then((result) => {
            if (!result.ok) return failed(result.error);
            // Swap the local id for the stored one, keeping any newer strokes on screen.
            const stored = result.decoration;
            setItems((list) =>
              list.map((d) =>
                d.kind === 'doodle' && d.side === side && stored
                  ? { ...d, id: stored.id, z: stored.z }
                  : d,
              ),
            );
          });
        }, DOODLE_SAVE_MS),
      );
    },
    [date, failed],
  );

  const setStrokes = useCallback((side: PageSide, strokes: DoodleStroke[]) => {
    setItems((list) => {
      const existing = doodleOf(list, side);
      if (existing) {
        return strokes.length === 0
          ? list.filter((d) => d !== existing)
          : list.map((d) => (d === existing ? { ...existing, strokes } : d));
      }
      if (strokes.length === 0) return list;
      const doodle: Doodle = {
        id: localDoodleId(side),
        kind: 'doodle',
        side,
        strokes,
        z: topZ(list),
      };
      return [...list, doodle];
    });
  }, []);

  const drawStrokes = useCallback<DecorContextValue['drawStrokes']>(
    (side, strokes, commit) => {
      setStrokes(side, strokes);
      if (commit) {
        setHistory((h) => ({
          undo: [...h.undo, { side, before: commit.before, after: strokes }],
          redo: [],
        }));
        scheduleDoodleSave(side);
      }
    },
    [setStrokes, scheduleDoodleSave],
  );

  const undo = useCallback(() => {
    const step = history.undo.at(-1);
    if (!step) return;
    setHistory((h) => ({ undo: h.undo.slice(0, -1), redo: [...h.redo, step] }));
    setStrokes(step.side, step.before);
    scheduleDoodleSave(step.side);
  }, [history, setStrokes, scheduleDoodleSave]);

  const redo = useCallback(() => {
    const step = history.redo.at(-1);
    if (!step) return;
    setHistory((h) => ({ undo: [...h.undo, step], redo: h.redo.slice(0, -1) }));
    setStrokes(step.side, step.after);
    scheduleDoodleSave(step.side);
  }, [history, setStrokes, scheduleDoodleSave]);

  // ── mode ──────────────────────────────────────────────────────────────────

  const setDecorating = useCallback((on: boolean) => {
    setDecoratingState(on);
    setSelectedId(null);
    setError(null);
    if (!on) setHistory({ undo: [], redo: [] });
  }, []);

  const select = useCallback((id: string | null) => setSelectedId(id), []);

  const value = useMemo<DecorContextValue>(
    () => ({
      date,
      canDecorate,
      decorating: decorating && canDecorate,
      setDecorating,
      tool,
      setTool: (t) => {
        setTool(t);
        setSelectedId(null);
      },
      pencil,
      setPencil,
      items,
      selectedId,
      freshId,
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
      drawStrokes,
      undo,
      redo,
      canUndo: history.undo.length > 0,
      canRedo: history.redo.length > 0,
    }),
    [
      date,
      canDecorate,
      decorating,
      setDecorating,
      tool,
      pencil,
      items,
      selectedId,
      freshId,
      select,
      targetSide,
      error,
      add,
      change,
      remove,
      toFront,
      toBack,
      strokesOf,
      drawStrokes,
      undo,
      redo,
      history,
    ],
  );

  return <DecorContext.Provider value={value}>{children}</DecorContext.Provider>;
}
