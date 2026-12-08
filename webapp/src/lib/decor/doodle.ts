import type { DoodleStroke, PencilColor } from '@journey/backend/shared';

/**
 * Pixel-pencil doodles (plan §3.6, drawn to match the pixel UI rather than with smooth
 * vector strokes). A stroke is a list of points in page percentages; it's drawn as chunky
 * square pixels on a fixed grid, joined with straight pixel lines. Points are kept close
 * together while drawing, so the eraser can cut a stroke cleanly wherever it passes.
 */

/** Size of one doodle pixel on screen, in CSS pixels (matches the pixel UI's unit). */
export const DOODLE_CELL = 3;

export const PENCIL_HEX: Record<PencilColor, string> = {
  graphite: '#4A4040',
  rose: '#D9617A',
  sunshine: '#E0A82E',
  leaf: '#4F9A47',
  sky: '#4A8CC4',
  lilac: '#9B7BC8',
};

export const PENCIL_LABELS: Record<PencilColor, string> = {
  graphite: 'Graphite',
  rose: 'Rose',
  sunshine: 'Sunshine',
  leaf: 'Leaf green',
  sky: 'Sky blue',
  lilac: 'Lilac',
};

/** The eraser's radius, in CSS pixels. */
export const ERASER_RADIUS = 9;

export interface PageBox {
  width: number;
  height: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Pointer position (CSS px within the page) → stored percentages. */
export function toPct(x: number, y: number, box: PageBox): [number, number] {
  return [round2((x / box.width) * 100), round2((y / box.height) * 100)];
}

/**
 * Adds a point to a stroke's flat point list, filling in points along the way so that no
 * two neighbours are more than one doodle pixel apart on screen.
 */
export function extend(points: number[], x: number, y: number, box: PageBox): number[] {
  const n = points.length;
  if (n < 2) return [...points, x, y];
  const px = points[n - 2]!;
  const py = points[n - 1]!;
  const dx = ((x - px) / 100) * box.width;
  const dy = ((y - py) / 100) * box.height;
  const steps = Math.ceil(Math.hypot(dx, dy) / DOODLE_CELL);
  if (steps === 0) return points;
  const next = [...points];
  for (let i = 1; i <= steps; i++) {
    next.push(round2(px + ((x - px) * i) / steps), round2(py + ((y - py) * i) / steps));
  }
  return next;
}

/**
 * Rubs out the parts of strokes within `radius` CSS px of (x, y) — given in percentages —
 * splitting strokes where they're cut, like a real eraser. Strokes left with a single
 * point are dropped. Returns the same array when nothing was erased.
 */
export function erase(
  strokes: DoodleStroke[],
  x: number,
  y: number,
  box: PageBox,
  radius = ERASER_RADIUS,
): DoodleStroke[] {
  const hit = (px: number, py: number) =>
    Math.hypot(((px - x) / 100) * box.width, ((py - y) / 100) * box.height) <= radius;

  let changed = false;
  const out: DoodleStroke[] = [];
  for (const stroke of strokes) {
    let cut = false;
    let piece: number[] = [];
    const pieces: number[][] = [];
    for (let i = 0; i < stroke.points.length; i += 2) {
      const px = stroke.points[i]!;
      const py = stroke.points[i + 1]!;
      if (hit(px, py)) {
        cut = true;
        if (piece.length) pieces.push(piece);
        piece = [];
      } else {
        piece.push(px, py);
      }
    }
    if (!cut) {
      out.push(stroke);
      continue;
    }
    changed = true;
    if (piece.length) pieces.push(piece);
    // Crumbs (a single point left over from a cut) are swept away.
    for (const points of pieces) if (points.length >= 4) out.push({ ...stroke, points });
  }
  return changed ? out : strokes;
}

/** The grid cells a stroke covers (cell size DOODLE_CELL), joined with pixel lines. */
export function strokeCells(stroke: DoodleStroke, box: PageBox): [number, number][] {
  const cells: [number, number][] = [];
  const toCell = (i: number): [number, number] => [
    Math.floor(((stroke.points[i]! / 100) * box.width) / DOODLE_CELL),
    Math.floor(((stroke.points[i + 1]! / 100) * box.height) / DOODLE_CELL),
  ];
  let [cx, cy] = toCell(0);
  cells.push([cx, cy]);
  for (let i = 2; i < stroke.points.length; i += 2) {
    const [tx, ty] = toCell(i);
    // Bresenham's line from the last cell to this one.
    const dx = Math.abs(tx - cx);
    const dy = -Math.abs(ty - cy);
    const sx = cx < tx ? 1 : -1;
    const sy = cy < ty ? 1 : -1;
    let err = dx + dy;
    while (cx !== tx || cy !== ty) {
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        cx += sx;
      }
      if (e2 <= dx) {
        err += dx;
        cy += sy;
      }
      cells.push([cx, cy]);
    }
  }
  return cells;
}

/** Draws strokes onto a canvas sized box × devicePixelRatio. */
export function drawDoodles(
  ctx: CanvasRenderingContext2D,
  strokes: DoodleStroke[],
  box: PageBox,
  ratio: number,
): void {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, box.width, box.height);
  for (const stroke of strokes) {
    ctx.fillStyle = PENCIL_HEX[stroke.color] ?? PENCIL_HEX.graphite;
    const size = stroke.size * DOODLE_CELL;
    // Size-2 strokes are two cells wide, centred on the line.
    const offset = stroke.size === 2 ? DOODLE_CELL / 2 : 0;
    for (const [cx, cy] of strokeCells(stroke, box)) {
      ctx.fillRect(cx * DOODLE_CELL - offset, cy * DOODLE_CELL - offset, size, size);
    }
  }
}
