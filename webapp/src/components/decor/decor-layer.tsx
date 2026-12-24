'use client';

import type { DecorationView, PageSide } from '@journey/backend/shared';

import { useOptionalDecor } from './decor-provider';
import { DoodleCanvas } from './doodle-canvas';
import { DrawSurface } from './draw-surface';
import { PlacedItem } from './placed-item';

export function DecorLayer({
  side,
  items,
  live = false,
}: {
  side: PageSide;
  items: DecorationView[];
  live?: boolean;
}) {
  const decor = useOptionalDecor();
  const active = live && !!decor?.decorating;
  const drawing = active && (decor.tool === 'pencil' || decor.tool === 'eraser');
  const arranging = active && !drawing;

  return (
    <div
      data-decor-layer={side}
      data-active={active ? '' : undefined}
      aria-label={active ? `Decorations on the ${side} page` : undefined}
      role={active ? 'group' : undefined}
      onPointerDown={
        arranging
          ? (e) => {
              if (e.target !== e.currentTarget) return;
              decor.select(null);
              decor.setTargetSide(side);
            }
          : undefined
      }
      className="[container-type:size] pointer-events-none absolute inset-0 overflow-hidden data-active:pointer-events-auto data-active:outline-2 data-active:-outline-offset-4 data-active:outline-[#c9b48f] data-active:outline-dashed data-dragging:z-30 data-dragging:overflow-visible"
    >
      {items
        .filter((item) => item.side === side)
        .map((item, i) =>
          item.kind === 'doodle' ? (
            <DoodleCanvas key={item.id} strokes={item.strokes} z={i + 1} />
          ) : (
            <PlacedItem key={item.id} item={item} z={i + 1} interactive={arranging} />
          ),
        )}
      {drawing ? <DrawSurface side={side} /> : null}
    </div>
  );
}
