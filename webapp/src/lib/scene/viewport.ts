import { H, W } from '@/lib/pixel/geometry';

import type { Point } from './play';

export interface Viewport {
  scale: number;
  left: number;
  top: number;
}

export interface SceneRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function coverFromBottom(width: number, height: number): Viewport {
  const scale = Math.max(width / W, height / H);
  return { scale, left: (width - W * scale) / 2, top: height - H * scale };
}

export function toScenePoint(viewport: Viewport, x: number, y: number): Point {
  return { x: (x - viewport.left) / viewport.scale, y: (y - viewport.top) / viewport.scale };
}

export function toScreenBox({ scale, left, top }: Viewport, { x, y, w, h }: SceneRegion) {
  return { left: left + x * scale, top: top + y * scale, width: w * scale, height: h * scale };
}
