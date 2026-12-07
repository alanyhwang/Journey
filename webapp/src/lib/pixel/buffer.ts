/**
 * A tiny pixel-art painting toolkit (plan §4, pixel meadow). Everything is drawn into an
 * RGBA buffer at low resolution and shown scaled up with crisp, square pixels.
 * Pure TypeScript — no DOM — so it runs in tests and on any canvas.
 */

export type Rgb = readonly [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/** 4×4 Bayer matrix, normalised to thresholds in (0, 1). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Ordered-dither threshold for a pixel: compare a blend amount against it. */
export function bayer(x: number, y: number): number {
  return BAYER[(y & 3) * 4 + (x & 3)] as number;
}

export class PixelBuffer {
  readonly data: Uint8ClampedArray;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x: number, y: number, c: Rgb): void {
    x |= 0;
    y |= 0;
    if (!this.inBounds(x, y)) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = 255;
  }

  get(x: number, y: number): Rgb {
    x = Math.max(0, Math.min(this.w - 1, x | 0));
    y = Math.max(0, Math.min(this.h - 1, y | 0));
    const i = (y * this.w + x) * 4;
    return [this.data[i] as number, this.data[i + 1] as number, this.data[i + 2] as number];
  }

  /** Two-colour ordered dither: amount 0 → a, 1 → b. */
  setDither(x: number, y: number, a: Rgb, b: Rgb, amount: number): void {
    this.set(x, y, amount > bayer(x, y) ? b : a);
  }

  /** Only paint where the dither says so (for dissolving props in and out). */
  setIf(x: number, y: number, c: Rgb, presence: number): void {
    if (presence > bayer(x, y)) this.set(x, y, c);
  }

  copyFrom(other: PixelBuffer): void {
    this.data.set(other.data);
  }

  rect(x: number, y: number, w: number, h: number, c: Rgb, presence = 1): void {
    for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y + h) | 0); j++) {
      for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x + w) | 0); i++) {
        if (presence >= 1) this.set(i, j, c);
        else this.setIf(i, j, c, presence);
      }
    }
  }

  /** Filled ellipse; `shade` lets callers pick a colour per pixel (lighting, dithering). */
  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    shade: Rgb | ((x: number, y: number, nx: number, ny: number) => Rgb | null),
  ): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const c = typeof shade === 'function' ? shade(x, y, nx, ny) : shade;
        if (c) this.set(x, y, c);
      }
    }
  }

  /** Filled polygon (even-odd scanline). */
  polygon(
    points: readonly (readonly [number, number])[],
    shade: Rgb | ((x: number, y: number) => Rgb | null),
  ): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, py] of points) {
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(this.h - 1, Math.ceil(maxY)); y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i] as readonly [number, number];
        const [x2, y2] = points[(i + 1) % points.length] as readonly [number, number];
        if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
          xs.push(x1 + ((sy - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k] as number); x < Math.round(xs[k + 1] as number); x++) {
          const c = typeof shade === 'function' ? shade(x, y) : shade;
          if (c) this.set(x, y, c);
        }
      }
    }
  }
}

/** Stable integer-hash noise in [0, 1) — identical everywhere (no Math.sin drift). */
export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x ^ Math.imul(y, 0x27d4eb2d) ^ Math.imul(seed, 0x165667b1), 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
