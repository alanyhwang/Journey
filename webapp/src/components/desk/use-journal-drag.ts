import { useEffect, useEffectEvent, useRef, type KeyboardEvent, type PointerEvent } from 'react';

import {
  boundsWithin,
  clampOffset,
  HOME,
  nudgeFor,
  type Bounds,
  type Offset,
} from '@/lib/journal-placement';

import { useJournalPosition } from './use-journal-position';

const DOUBLE_PRESS_MS = 400;
const DOUBLE_PRESS_DISTANCE = 5;

interface Press {
  time: number;
  x: number;
  y: number;
}

interface Drag {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  from: Offset;
  bounds: Bounds;
  next: Offset | null;
  frame: number;
}

const translateOf = ({ x, y }: Offset) => `${x}px ${y}px`;

function isDragHandle(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || !target.closest('[data-drag-handle]')) return false;
  const control = target.closest('a, button, input, textarea, select, label');
  return !control || control.hasAttribute('data-drag-handle');
}

function isDoublePress(previous: Press | null, press: Press): boolean {
  return (
    previous !== null &&
    press.time - previous.time < DOUBLE_PRESS_MS &&
    Math.abs(press.x - previous.x) < DOUBLE_PRESS_DISTANCE &&
    Math.abs(press.y - previous.y) < DOUBLE_PRESS_DISTANCE
  );
}

export function useJournalDrag() {
  const journalRef = useRef<HTMLDivElement>(null);
  const [offset, saveOffset] = useJournalPosition();
  const activeDrag = useRef<Drag | null>(null);
  const lastPress = useRef<Press | null>(null);

  const boundsNow = (): Bounds => {
    const box = journalRef.current?.getBoundingClientRect();
    if (!box) return { minX: offset.x, maxX: offset.x, minY: offset.y, maxY: offset.y };
    return boundsWithin({ width: window.innerWidth, height: window.innerHeight }, box, offset);
  };

  const pullBackOnScreen = useEffectEvent(() => {
    const next = clampOffset(offset, boundsNow());
    if (next.x !== offset.x || next.y !== offset.y) saveOffset(next);
  });
  useEffect(() => {
    const onResize = () => pullBackOnScreen();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !isDragHandle(e.target)) return;
    e.preventDefault();
    const press = { time: e.timeStamp, x: e.clientX, y: e.clientY };
    if (isDoublePress(lastPress.current, press)) {
      lastPress.current = null;
      saveOffset(HOME);
      return;
    }
    lastPress.current = press;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = '';
    activeDrag.current = {
      pointerId: e.pointerId,
      pointerX: e.clientX,
      pointerY: e.clientY,
      from: offset,
      bounds: boundsNow(),
      next: null,
      frame: 0,
    };
  };

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const current = activeDrag.current;
    if (!current || current.pointerId !== e.pointerId) return;
    current.next = clampOffset(
      {
        x: Math.round(current.from.x + e.clientX - current.pointerX),
        y: Math.round(current.from.y + e.clientY - current.pointerY),
      },
      current.bounds,
    );
    if (current.frame) return;
    const element = e.currentTarget;
    current.frame = requestAnimationFrame(() => {
      current.frame = 0;
      if (current.next) element.style.translate = translateOf(current.next);
    });
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const current = activeDrag.current;
    if (!current || current.pointerId !== e.pointerId) return;
    activeDrag.current = null;
    cancelAnimationFrame(current.frame);
    const element = e.currentTarget;
    delete element.dataset.dragging;
    if (current.next) {
      element.style.translate = translateOf(current.next);
      saveOffset(current.next);
    }
  };

  const moveWithKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element) || !e.target.hasAttribute('data-drag-grip')) return;
    if (e.key === 'Home') {
      e.preventDefault();
      saveOffset(HOME);
      return;
    }
    const nudge = nudgeFor(e.key, e.shiftKey);
    if (!nudge) return;
    e.preventDefault();
    saveOffset(clampOffset({ x: offset.x + nudge.x, y: offset.y + nudge.y }, boundsNow()));
  };

  return { journalRef, offset, startDrag, drag, endDrag, moveWithKeys };
}
