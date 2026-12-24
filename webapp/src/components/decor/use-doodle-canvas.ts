import type { DoodleStroke } from '@journey/backend/shared';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { drawDoodles, type PageBox } from '@/lib/decor/doodle';

export function fitCanvas(canvas: HTMLCanvasElement, box: PageBox): number {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  return ratio;
}

export function useDoodleCanvas(strokes: DoodleStroke[]) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<PageBox | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setBox((b) => (b && b.width === width && b.height === height ? b : { width, height }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !box) return;
    const ratio = fitCanvas(canvas, box);
    const ctx = canvas.getContext('2d');
    if (ctx) drawDoodles(ctx, strokes, box, ratio);
  }, [box, strokes]);

  return canvasRef;
}
