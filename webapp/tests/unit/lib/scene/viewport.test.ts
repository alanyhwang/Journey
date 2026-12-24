import { describe, expect, it } from 'vitest';

import { H, W } from '@/lib/pixel/geometry';
import { coverFromBottom, toScenePoint, toScreenBox } from '@/lib/scene/viewport';

describe('scene viewport', () => {
  it('covers the window with the ground at the bottom edge', () => {
    const wide = coverFromBottom(W * 4, H * 2);
    expect(wide).toEqual({ scale: 4, left: 0, top: -H * 2 });
    const tall = coverFromBottom(W, H * 3);
    expect(tall).toEqual({ scale: 3, left: -W, top: 0 });
  });

  it('maps the screen to the scene and back', () => {
    const viewport = coverFromBottom(1100, 900);
    const box = toScreenBox(viewport, { x: 40, y: 200, w: 10, h: 5 });
    const point = toScenePoint(viewport, box.left, box.top);
    expect(point.x).toBeCloseTo(40);
    expect(point.y).toBeCloseTo(200);
    expect(box.width).toBeCloseTo(10 * viewport.scale);
  });
});
