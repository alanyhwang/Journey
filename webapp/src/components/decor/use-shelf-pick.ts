import type { PageSide } from '@journey/backend/shared';
import { useRef, useState, type PointerEvent } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import type { DecorationPick } from '@/lib/decor/items';
import { isWithin, percentOnPage } from '@/lib/decor/placement';

import { useDecor } from './decor-provider';

const DRAG_THRESHOLD_PX = 5;

interface Point {
  x: number;
  y: number;
}

const nearTheMiddle = (): Point => ({
  x: Math.round(35 + Math.random() * 30),
  y: Math.round(30 + Math.random() * 35),
});

function spotOnOpenPage(pointer: Point): (Point & { side: PageSide }) | null {
  const layers = document.querySelectorAll<HTMLElement>('[data-decor-layer][data-active]');
  for (const layer of layers) {
    const page = layer.getBoundingClientRect();
    if (isWithin(page, pointer)) {
      return { side: layer.dataset.decorLayer as PageSide, ...percentOnPage(page, pointer) };
    }
  }
  return null;
}

export function useShelfPick(pick: DecorationPick) {
  const { add, targetSide } = useDecor();
  const { play } = usePreferences();
  const [ghostAt, setGhostAt] = useState<Point | null>(null);
  const press = useRef<(Point & { dragging: boolean }) | null>(null);
  const clickEndsDrag = useRef(false);

  const letGo = () => {
    press.current = null;
    setGhostAt(null);
  };

  const pickProps = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      press.current = { x: e.clientX, y: e.clientY, dragging: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      if (!p) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) > DRAG_THRESHOLD_PX) {
        p.dragging = true;
        play('peel');
      }
      if (p.dragging) setGhostAt({ x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const dragged = press.current?.dragging;
      letGo();
      if (!dragged) return;
      clickEndsDrag.current = true;
      const spot = spotOnOpenPage({ x: e.clientX, y: e.clientY });
      if (spot) add({ ...pick, ...spot });
    },
    onPointerCancel: letGo,
    onClick: () => {
      if (clickEndsDrag.current) {
        clickEndsDrag.current = false;
        return;
      }
      play('peel');
      add({ ...pick, side: targetSide, ...nearTheMiddle() });
    },
  };

  return { pickProps, ghostAt };
}
