import { useEffect, useRef, useState, type RefObject } from 'react';

import { MeadowStage, type StageView } from '@/lib/scene/meadow-stage';
import type { Hemisphere } from '@/lib/season';

export function useMeadowStage({
  view,
  hemisphere,
  positionRef,
  idleAntics,
}: {
  view: StageView;
  hemisphere: Hemisphere;
  positionRef: RefObject<number>;
  idleAntics: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage] = useState(() => new MeadowStage(view));

  useEffect(() => {
    stage.setView(view);
  }, [stage, view]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    return stage.startRendering(ctx, hemisphere, () => positionRef.current);
  }, [stage, hemisphere, positionRef]);

  useEffect(() => {
    if (!idleAntics) return;
    return stage.startIdleAntics();
  }, [stage, idleAntics]);

  return { canvasRef, stage };
}
