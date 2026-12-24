import type { PageSide } from '@journey/backend/shared';

import { useDoodling } from './use-doodling';

export function DrawSurface({ side }: { side: PageSide }) {
  const { previewRef, erasing, surfaceProps } = useDoodling(side);
  return (
    <div
      data-draw-surface={side}
      aria-hidden="true"
      {...surfaceProps}
      className={`absolute inset-0 z-[9999] touch-none ${erasing ? 'cursor-cell' : 'cursor-crosshair'}`}
    >
      <canvas ref={previewRef} data-doodle-preview className="pointer-events-none size-full" />
    </div>
  );
}
