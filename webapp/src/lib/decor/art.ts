/**
 * Helpers for decoration art drawn as character grids (one character = one pixel), like the
 * meadow sprites and pixel icons.
 */

export type Grid = readonly string[];

/** The die-cut sticker border is drawn with this character. */
export const DIE_CUT = '@';

const at = (grid: Grid, x: number, y: number) => grid[y]?.[x] ?? '.';
const solid = (ch: string) => ch !== '.' && ch !== ' ';

/**
 * Pads the art and grows a white die-cut border around it (plan §3.5): first straight out by
 * one pixel, then once more including the diagonals, which rounds the corners.
 */
export function dieCut(grid: Grid): string[] {
  const pad = 2;
  const w = Math.max(...grid.map((r) => r.length)) + pad * 2;
  const h = grid.length + pad * 2;
  let rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => at(grid, x - pad, y - pad)).join(''),
  );
  const grow = (diagonal: boolean) => {
    const around = diagonal
      ? [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]
      : [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
    rows = rows.map((row, y) =>
      Array.from(row, (ch, x) =>
        solid(ch) || !around.some(([dx, dy]) => solid(at(rows, x + dx!, y + dy!))) ? ch : DIE_CUT,
      ).join(''),
    );
  };
  grow(false);
  grow(true);
  return rows;
}

/** Width and height of a grid, in art pixels. */
export function gridSize(grid: Grid): { w: number; h: number } {
  return { w: Math.max(...grid.map((r) => r.length)), h: grid.length };
}

/** A grid as a small SVG document (for CSS backgrounds such as washi tape patterns). */
export function gridSvg(grid: Grid, colors: Record<string, string>, background?: string): string {
  const { w, h } = gridSize(grid);
  let rects = background ? `<rect width="${w}" height="${h}" fill="${background}"/>` : '';
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x] as string;
      const fill = colors[ch];
      let run = 1;
      while (row[x + run] === ch) run++;
      if (fill) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${fill}"/>`;
      x += run;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>`;
}

/** A CSS `url(…)` for an SVG document. */
export function svgUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * A grid drawn by a function of each pixel — for shapes that are easier to compute than to
 * type, like the rainbow's arcs.
 */
export function plot(w: number, h: number, pixel: (x: number, y: number) => string): string[] {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => pixel(x, y)).join(''),
  );
}
