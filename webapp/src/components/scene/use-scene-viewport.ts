import { useEffect, useState, type RefObject } from 'react';

import { coverFromBottom, type Viewport } from '@/lib/scene/viewport';

export function useSceneViewport(canvasRef: RefObject<HTMLCanvasElement | null>): Viewport | null {
  const [viewport, setViewport] = useState<Viewport | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      setViewport(coverFromBottom(width, height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);

  return viewport;
}
