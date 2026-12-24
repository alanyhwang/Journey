import type { DecorationPatch } from '@journey/backend/shared';
import { useRef, type PointerEvent } from 'react';

import {
  clampPercent,
  dragPatch,
  isWithin,
  oppositeSide,
  percentOnPage,
  type DragMode,
  type DragStart,
  type PlacedDecoration,
} from '@/lib/decor/placement';

import { useOptionalDecor } from './decor-provider';
import { placedStyle } from './placed-style';

const DRAG_THRESHOLD_PX = 2;

type HandlePointerEvent = PointerEvent<HTMLElement>;

const layerOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-decor-layer]');

export function useItemDrag(item: PlacedDecoration, z: number) {
  const decor = useOptionalDecor();
  const nodeRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const drag = useRef<{ start: DragStart; patch: DecorationPatch | null } | null>(null);

  const preview = (original: PlacedDecoration, patch: DecorationPatch) => {
    if (!nodeRef.current) return;
    const previewed = { ...original, ...patch } as PlacedDecoration;
    Object.assign(nodeRef.current.style, placedStyle(previewed, z));
  };

  const startDrag = (mode: DragMode) => (e: HandlePointerEvent) => {
    const layer = layerOf(e.currentTarget);
    if (!decor || !layer || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    decor.select(item.id);
    decor.setTargetSide(item.side);
    drag.current = {
      start: {
        mode,
        pointer: { x: e.clientX, y: e.clientY },
        page: layer.getBoundingClientRect(),
        item,
      },
      patch: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === 'move') layer.dataset.dragging = '';
  };

  const moveDrag = (e: HandlePointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { pointer } = d.start;
    const moved = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y);
    if (!d.patch && moved < DRAG_THRESHOLD_PX) return;
    const patch = dragPatch(d.start, { x: e.clientX, y: e.clientY });
    d.patch = patch;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => preview(d.start.item, patch));
  };

  const endDrag = (e: HandlePointerEvent) => {
    const d = drag.current;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    const layer = layerOf(e.currentTarget);
    if (layer) delete layer.dataset.dragging;
    if (!d?.patch || !decor) return;

    const moving = d.start.mode === 'move';
    const crossed = moving ? spotOnOtherPage(layer, { x: e.clientX, y: e.clientY }) : null;
    if (crossed) {
      decor.setTargetSide(crossed.side);
      decor.change(item.id, crossed);
      return;
    }
    const dropped = moving
      ? { x: clampPercent(d.patch.x ?? item.x), y: clampPercent(d.patch.y ?? item.y) }
      : d.patch;
    preview(d.start.item, dropped);
    decor.change(item.id, dropped);
  };

  const spotOnOtherPage = (layer: HTMLElement | null, pointer: { x: number; y: number }) => {
    const side = oppositeSide(item.side);
    const page = layer
      ?.closest('[data-decor-spread]')
      ?.querySelector(`[data-decor-layer="${side}"]`)
      ?.getBoundingClientRect();
    return page && isWithin(page, pointer) ? { side, ...percentOnPage(page, pointer) } : null;
  };

  return { nodeRef, startDrag, moveDrag, endDrag };
}
