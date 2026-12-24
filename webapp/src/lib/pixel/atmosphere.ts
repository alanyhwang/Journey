import type { SeasonWeights } from '@/lib/season';

import { bayer, hash2, mixRgb, type PixelBuffer, type Rgb } from './buffer';
import { CHIMNEY, H, POND, W, type SceneMasks } from './geometry';
import type { Palette } from './palettes';

const CLOUDS = [
  { x: 40, y: 22, size: 1.2, speed: 1.6 },
  { x: 150, y: 12, size: 0.9, speed: 1.1 },
  { x: 300, y: 46, size: 1, speed: 1.35 },
  { x: 210, y: 60, size: 0.7, speed: 0.9 },
];
const CLOUD_PUFFS = [
  { dx: -14, dy: 2, r: 8 },
  { dx: -4, dy: -3, r: 10 },
  { dx: 8, dy: -1, r: 9 },
  { dx: 17, dy: 3, r: 6 },
  { dx: 0, dy: 4, r: 9 },
];
const SMOKE_RISE = 45;
const SNOW: Rgb = [255, 255, 255];
const PETALS: Rgb[] = [
  [249, 198, 211],
  [244, 163, 187],
  [255, 255, 255],
];
const FALLING_LEAVES: Rgb[] = [
  [255, 154, 60],
  [255, 201, 60],
  [140, 193, 82],
  [255, 122, 69],
];
const FIREFLY_GLOW: Rgb = [255, 243, 160];

export interface FrameOptions {
  t: number;
  particles: boolean;
  sun: boolean;
}

export function paintFrame(
  out: PixelBuffer,
  base: PixelBuffer,
  p: Palette,
  w: SeasonWeights,
  masks: SceneMasks,
  { t, particles, sun: showSun }: FrameOptions,
): void {
  out.copyFrom(base);
  if (showSun) sun(out, p, masks);
  clouds(out, p, masks, t);
  pondSurface(out, base, p, masks, t);
  smoke(out, p, t);
  if (particles) seasonParticles(out, w, t);
}

function sun(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  buf.ellipse(266, 36, 17, 17, (x, y, nx, ny) => {
    if (!masks.sky[y * W + x]) return null;
    const d = Math.sqrt(nx * nx + ny * ny);
    if (d < 0.62) return p.sun;
    return (1 - d) * 2.4 > bayer(x, y) ? p.sunGlow : null;
  });
}

function clouds(buf: PixelBuffer, p: Palette, masks: SceneMasks, t: number) {
  for (const { x: x0, y: y0, size: s, speed: v } of CLOUDS) {
    const span = W + 80;
    const cx = ((((x0 + t * v) % span) + span) % span) - 40;
    for (const { dx, dy, r } of CLOUD_PUFFS) {
      buf.ellipse(cx + dx * s, y0 + dy * s, r * s, r * s * 0.75, (x, y, _nx, ny) => {
        if (!masks.sky[y * W + x]) return null;
        return ny > 0.35 ? p.cloudShade : p.cloud;
      });
    }
  }
}

function pondSurface(
  out: PixelBuffer,
  base: PixelBuffer,
  p: Palette,
  masks: SceneMasks,
  t: number,
) {
  const top = POND.cy - POND.ry;
  for (let y = top; y <= POND.cy + POND.ry; y++) {
    const ripple = Math.round(Math.sin(t * 1.6 + y * 0.9) * 1.2);
    const srcY = Math.max(0, top - Math.round((y - top) * 3.2) - 4);
    for (let x = POND.cx - POND.rx; x <= POND.cx + POND.rx; x++) {
      if (!out.inBounds(x, y) || !masks.pond[y * W + x]) continue;
      const reflected = base.get(x + ripple, srcY);
      let c = mixRgb(reflected, p.water, 0.5);
      if ((y + Math.floor(t * 3)) % 7 === 0 && hash2(x >> 2, y, 13) > 0.6)
        c = mixRgb(c, p.waterDark, 0.4);
      out.set(x, y, c);
      const sparkle = hash2(x >> 1, y, Math.floor(t * 2.5));
      if (sparkle > 0.985) out.set(x, y, p.waterLight);
    }
  }
}

function smoke(buf: PixelBuffer, p: Palette, t: number) {
  for (let i = 0; i < 5; i++) {
    const risen = (t * 5 + i * 9) % SMOKE_RISE;
    const y = CHIMNEY.y - 2 - risen;
    const x = CHIMNEY.x + Math.sin((t + i) * 0.8) * 2 + risen * 0.35;
    const r = 1.5 + risen / 14;
    const fade = 1 - risen / SMOKE_RISE;
    buf.ellipse(x, y, r, r, (px, py) =>
      fade > bayer(px, py) ? mixRgb(p.cloud, p.cloudShade, 0.5) : null,
    );
  }
}

function seasonParticles(buf: PixelBuffer, w: SeasonWeights, t: number) {
  snowfall(buf, Math.round(70 * w.winter), t);
  petalfall(buf, Math.round(40 * w.spring), t);
  leaffall(buf, Math.round(36 * w.autumn), t);
  fireflies(buf, Math.round(18 * w.summer), t);
}

function drift(
  { count, seed, speed }: { count: number; seed: number; speed: number },
  t: number,
  draw: (x: number, y: number, i: number) => void,
) {
  for (let i = 0; i < count; i++) {
    const vx = (hash2(i, 1, seed) - 0.5) * 6;
    const vy = speed * (0.6 + hash2(i, 2, seed) * 0.8);
    const y = (hash2(i, 3, seed) * H + t * vy) % (H + 10);
    const x = (((hash2(i, 4, seed) * W + t * vx + Math.sin(t * 1.3 + i) * 4) % W) + W) % W;
    draw(Math.round(x), Math.round(y) - 5, i);
  }
}

function snowfall(buf: PixelBuffer, count: number, t: number) {
  drift({ count, seed: 101, speed: 14 }, t, (x, y, i) => {
    buf.set(x, y, SNOW);
    if (i % 3 === 0) buf.set(x + 1, y, SNOW);
  });
}

function petalfall(buf: PixelBuffer, count: number, t: number) {
  drift({ count, seed: 202, speed: 9 }, t, (x, y, i) => {
    const c = PETALS[i % PETALS.length]!;
    buf.set(x, y, c);
    buf.set(x + 1, y, c);
  });
}

function leaffall(buf: PixelBuffer, count: number, t: number) {
  drift({ count, seed: 303, speed: 8 }, t, (x, y, i) => {
    const c = FALLING_LEAVES[i % FALLING_LEAVES.length]!;
    const flutter = Math.floor(t * 2 + i) % 2 ? 1 : -1;
    buf.set(x, y, c);
    buf.set(x + flutter, y + 1, c);
  });
}

function fireflies(buf: PixelBuffer, count: number, t: number) {
  for (let i = 0; i < count; i++) {
    const glowing = Math.sin(t * 2.2 + i * 1.7) > 0.2;
    if (!glowing) continue;
    const x = Math.round(hash2(i, 5, 404) * W + Math.sin(t * 0.7 + i) * 6);
    const y = Math.round(150 + hash2(i, 6, 404) * 60 + Math.cos(t * 0.9 + i) * 4);
    buf.set(x, y, FIREFLY_GLOW);
  }
}
