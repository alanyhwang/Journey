import { useRef, type PointerEvent } from 'react';

import type { ToyKind } from '@/lib/pixel/props';
import type { Point } from '@/lib/scene/play';

const DRAG_THRESHOLD_PX = 6;
const TRAIL_LENGTH = 5;
const FLICK_WINDOW_MS = 120;

interface TrailPoint extends Point {
  time: number;
}

export interface ToyHandlers {
  onDrag: (toy: ToyKind, at: Point) => void;
  onDrop: (toy: ToyKind, at: Point, flungFrom: Point | null) => void;
  onToss: (toy: ToyKind) => void;
}

const trailPoint = (e: PointerEvent): TrailPoint => ({
  x: e.clientX,
  y: e.clientY,
  time: e.timeStamp,
});

export function useToyFling({ onDrag, onDrop, onToss }: ToyHandlers) {
  const press = useRef<{ dragging: boolean; trail: TrailPoint[] } | null>(null);
  const clickEndsDrag = useRef(false);

  return (toy: ToyKind) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      press.current = { dragging: false, trail: [trailPoint(e)] };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      if (!p) return;
      const here = trailPoint(e);
      const oldest = p.trail[0]!;
      if (Math.hypot(here.x - oldest.x, here.y - oldest.y) > DRAG_THRESHOLD_PX) p.dragging = true;
      p.trail = [...p.trail, here].slice(-TRAIL_LENGTH);
      if (p.dragging) onDrag(toy, { x: here.x, y: here.y });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      press.current = null;
      if (!p?.dragging) return;
      clickEndsDrag.current = true;
      const flungFrom = p.trail.find(({ time }) => e.timeStamp - time < FLICK_WINDOW_MS) ?? null;
      onDrop(toy, { x: e.clientX, y: e.clientY }, flungFrom);
    },
    onPointerCancel: () => {
      press.current = null;
    },
    onClick: () => {
      if (clickEndsDrag.current) clickEndsDrag.current = false;
      else onToss(toy);
    },
  });
}
