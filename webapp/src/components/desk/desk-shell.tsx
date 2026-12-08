'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { useSceneDim, useSceneObjects, useSceneRest } from '@/components/scene/scene-provider';
import { LeafIcon } from '@/components/ui/icons';

import { HOME, useJournalPosition, type Offset } from './use-journal-position';

/** Text fields count as "writing" — the meadow quiets down while they have focus. */
function isWriting(el: EventTarget | null): boolean {
  return (
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search'))
  );
}

/** Keep at least this much of a gap between the journal and the window edge. */
const EDGE = 8;
/** Arrow-key nudge on the grip (Shift: bigger steps). */
const NUDGE = 16;
/** Two presses on the band this close together count as a double-click. */
const DOUBLE_PRESS_MS = 400;

type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

const clampAxis = (v: number, min: number, max: number) =>
  min > max ? v : Math.min(max, Math.max(min, v));
const clamp = (o: Offset, b: Bounds): Offset => ({
  x: clampAxis(o.x, b.minX, b.maxX),
  y: clampAxis(o.y, b.minY, b.maxY),
});

/** Does this pointer-down start a drag? Only on the journal's handle, not its buttons. */
function isDragStart(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || !target.closest('[data-drag-handle]')) return false;
  const control = target.closest('a, button, input, textarea, select, label');
  return !control || control.hasAttribute('data-drag-handle');
}

/**
 * The desk layout (plan §2): the tall sidebar on the left and the journal on the right,
 * floating over the meadow with room around them to see it. "Enjoy the meadow" puts both
 * away (scene mode, `?scene=1`): the calendar then hangs on the tree and the journal
 * waits on the picnic blanket — click either to come back.
 *
 * The journal can be dragged anywhere on screen by its top band (or nudged with the arrow
 * keys on its grip); double-click the band or press Home on the grip to put it back. The
 * spot is remembered in this browser.
 */
export function DeskShell({
  today,
  sidebar,
  children,
}: {
  today: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // ?scene=1 opens straight into scene mode.
  const startInScene = useSearchParams().get('scene') === '1';
  const [sceneMode, setSceneMode] = useState(startInScene);
  const [writing, setWriting] = useState(false);
  useSceneRest(sceneMode);
  useSceneDim(writing && !sceneMode);

  // Switch scene mode, keeping ?scene in the URL so a reload stays put.
  const setScene = useCallback((on: boolean) => {
    setSceneMode(on);
    const url = new URL(window.location.href);
    if (on) url.searchParams.set('scene', '1');
    else url.searchParams.delete('scene');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }, []);

  const objects = useMemo(
    () =>
      sceneMode
        ? {
            onOpenCalendar: () => setScene(false),
            // The new URL has no ?scene, so just navigate.
            onOpenJournal: () => {
              setSceneMode(false);
              router.push(`/journal/${today}`);
            },
          }
        : null,
    [sceneMode, today, router, setScene],
  );
  useSceneObjects(objects);

  // ── dragging the journal ──
  const journal = useRef<HTMLDivElement>(null);
  const [offset, save] = useJournalPosition();
  // While dragging, the position goes straight to the element's style once per frame —
  // no React render per mouse move — and is saved (re-rendered) only on release.
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    from: Offset;
    bounds: Bounds;
    next: Offset | null;
    frame: number;
  } | null>(null);

  /** Offsets that keep the journal inside the window, measured from where it is now. */
  const boundsFrom = useCallback((from: Offset): Bounds => {
    const r = journal.current?.getBoundingClientRect();
    if (!r) return { minX: from.x, maxX: from.x, minY: from.y, maxY: from.y };
    return {
      minX: from.x - r.left + EDGE,
      maxX: from.x + window.innerWidth - r.right - EDGE,
      minY: from.y - r.top + EDGE,
      maxY: from.y + window.innerHeight - r.bottom - EDGE,
    };
  }, []);

  // If the window shrinks, pull the journal back on screen.
  const savedRef = useRef(offset);
  useEffect(() => {
    savedRef.current = offset;
  }, [offset]);
  useEffect(() => {
    const onResize = () => {
      const from = savedRef.current;
      const next = clamp(from, boundsFrom(from));
      if (next.x !== from.x || next.y !== from.y) save(next);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [boundsFrom, save]);

  const lastPress = useRef<{ t: number; x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !isDragStart(e.target)) return;
    e.preventDefault();
    // A second press on the band within a moment = double-click: back to the usual spot.
    // (Detected here because pointer capture retargets the dblclick event.)
    const last = lastPress.current;
    lastPress.current = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    if (
      last &&
      e.timeStamp - last.t < DOUBLE_PRESS_MS &&
      Math.abs(e.clientX - last.x) < 5 &&
      Math.abs(e.clientY - last.y) < 5
    ) {
      lastPress.current = null;
      save(HOME);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = ''; // own compositor layer + on top (see className)
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: offset,
      bounds: boundsFrom(offset),
      next: null,
      frame: 0,
    };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const next = clamp(
      {
        x: Math.round(d.from.x + e.clientX - d.x), // whole pixels keep the pixel fonts crisp
        y: Math.round(d.from.y + e.clientY - d.y),
      },
      d.bounds,
    );
    d.next = next;
    if (d.frame) return; // already scheduled for this frame
    const el = e.currentTarget;
    d.frame = requestAnimationFrame(() => {
      d.frame = 0;
      if (d.next) el.style.translate = `${d.next.x}px ${d.next.y}px`;
    });
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(d.frame);
    const el = e.currentTarget;
    delete el.dataset.dragging;
    if (d.next) {
      el.style.translate = `${d.next.x}px ${d.next.y}px`;
      save(d.next);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element) || !e.target.hasAttribute('data-drag-grip')) return;
    const step = e.shiftKey ? NUDGE * 4 : NUDGE;
    const delta: Record<string, Offset> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    if (e.key === 'Home') {
      e.preventDefault();
      save(HOME);
    } else if (delta[e.key]) {
      e.preventDefault();
      const move = delta[e.key] as Offset;
      save(clamp({ x: offset.x + move.x, y: offset.y + move.y }, boundsFrom(offset)));
    }
  };

  /** Put away in scene mode (fades and slides out in pixel steps). */
  const away = (extra: string) =>
    `transition-[opacity,transform] duration-300 [transition-timing-function:steps(4)] ${
      sceneMode ? `opacity-0 ${extra}` : ''
    }`;

  return (
    <main className="pointer-events-none grid h-dvh min-w-[1024px] grid-cols-[300px_minmax(0,1fr)] gap-6 py-4 pr-6 pl-4">
      <aside
        aria-label="Sidebar"
        data-desk-sidebar
        inert={sceneMode}
        className={`wood-scroll flex min-h-0 flex-col gap-3 overflow-x-hidden pr-1 pb-2 ${away('-translate-x-6')} ${sceneMode ? 'pointer-events-none' : 'pointer-events-auto'}`}
      >
        {sidebar}
        {/* The decorate drawer opens here, in place of the calendar (phase 6). */}
        <div data-decor-slot className="flex min-h-0 flex-1 flex-col empty:hidden" />
      </aside>

      {/* The column itself lets clicks through to the meadow; only the journal catches them. */}
      <div
        inert={sceneMode}
        className={`flex min-h-0 items-center justify-center ${away('translate-y-6')} pointer-events-none`}
      >
        <div
          ref={journal}
          data-testid="journal"
          className={`flex w-full max-w-[860px] data-dragging:z-30 data-dragging:[will-change:translate] ${sceneMode ? '' : 'pointer-events-auto'}`}
          style={{ translate: `${offset.x}px ${offset.y}px` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
          onFocus={(e) => setWriting(isWriting(e.target))}
          onBlur={(e) => {
            if (!isWriting(e.relatedTarget)) setWriting(false);
          }}
        >
          {children}
        </div>
      </div>

      <button
        type="button"
        data-sound="tick"
        onClick={() => setScene(!sceneMode)}
        aria-pressed={sceneMode}
        className="px-frame px-btn pointer-events-auto fixed right-[120px] bottom-4 z-40 flex h-10 items-center gap-2 px-3 font-display text-base font-bold"
      >
        <LeafIcon className="text-meadow" />
        {sceneMode ? 'Show calendar & journal' : 'Enjoy the meadow'}
      </button>
    </main>
  );
}
