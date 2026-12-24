import type { DoodleStroke } from '@journey/backend/shared';

import { useDoodleCanvas } from './use-doodle-canvas';

export function DoodleCanvas({ strokes, z }: { strokes: DoodleStroke[]; z: number }) {
  const canvasRef = useDoodleCanvas(strokes);
  return (
    <canvas
      ref={canvasRef}
      data-decoration="doodle"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      style={{ zIndex: z }}
    />
  );
}
