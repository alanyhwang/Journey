export interface Offset {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Size {
  width: number;
  height: number;
}

export const HOME: Offset = { x: 0, y: 0 };

const EDGE_GAP = 8;
const NUDGE = 16;
const BIG_NUDGE = NUDGE * 4;

const DIRECTIONS: Record<string, Offset> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const clampAxis = (value: number, min: number, max: number) =>
  min > max ? value : Math.min(max, Math.max(min, value));

export function clampOffset(offset: Offset, bounds: Bounds): Offset {
  return {
    x: clampAxis(offset.x, bounds.minX, bounds.maxX),
    y: clampAxis(offset.y, bounds.minY, bounds.maxY),
  };
}

export function boundsWithin(viewport: Size, box: Box, currentOffset: Offset): Bounds {
  return {
    minX: currentOffset.x - box.left + EDGE_GAP,
    maxX: currentOffset.x + viewport.width - box.right - EDGE_GAP,
    minY: currentOffset.y - box.top + EDGE_GAP,
    maxY: currentOffset.y + viewport.height - box.bottom - EDGE_GAP,
  };
}

export function nudgeFor(key: string, bigStep: boolean): Offset | null {
  const direction = DIRECTIONS[key];
  if (!direction) return null;
  const step = bigStep ? BIG_NUDGE : NUDGE;
  return { x: direction.x * step, y: direction.y * step };
}
