import type { SeasonWeights } from '@/lib/season';

import { bayer, hash2, mixRgb, PixelBuffer, type Rgb } from './buffer';
import type { Palette } from './palettes';

/**
 * The pixel meadow (plan §4): a forest clearing with a log cabin, a winding path, a pond
 * reflecting a snow-capped mountain, and layered pines — original art inspired by cosy
 * pixel landscapes. Painted at 360×225 and shown 4× with square pixels.
 *
 * paintStatic() draws everything that only changes with the season; paintFrame() copies it
 * and adds what moves (clouds, water shimmer, smoke, particles). Sprites are drawn by the
 * caller on top.
 */
export const W = 360;
export const H = 225;
export const HORIZON = 138;

const POND = { cx: 238, cy: 188, rx: 80, ry: 22 };
const CHIMNEY = { x: 52, y: 100 };

export interface SceneMasks {
  /** 1 where the pixel is open sky (clouds may drift there). */
  sky: Uint8Array;
  /** 1 where the pixel is pond water. */
  pond: Uint8Array;
}

export function createMasks(): SceneMasks {
  return { sky: new Uint8Array(W * H), pond: new Uint8Array(W * H) };
}

// ── static layer ─────────────────────────────────────────────────────────────

export function paintStatic(
  buf: PixelBuffer,
  p: Palette,
  w: SeasonWeights,
  masks: SceneMasks,
): void {
  masks.sky.fill(0);
  masks.pond.fill(0);
  sky(buf, p, masks);
  mountains(buf, p, masks);
  farForest(buf, p, masks);
  ground(buf, p);
  deciduousGrove(buf, p);
  for (const [x, base, h] of PINES_BACK) pine(buf, p, x, base, h);
  path(buf, p);
  cabin(buf, p);
  pondBase(buf, p, masks);
  for (const [x, base, h] of PINES_FRONT) pine(buf, p, x, base, h);
  flowers(buf, p);
  seasonalProps(buf, p, w);
  fallenLog(buf, p);
  framingTrees(buf, p);
}

function sky(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  const bands = [p.sky0, p.sky1, p.sky2, p.sky3];
  for (let y = 0; y < HORIZON; y++) {
    const t = (y / HORIZON) * (bands.length - 1);
    const i = Math.min(bands.length - 2, Math.floor(t));
    for (let x = 0; x < W; x++) {
      // Solid bands, dithered only in a thin strip where they meet (classic pixel-art sky).
      const d = t - i;
      buf.setDither(x, y, bands[i] as Rgb, bands[i + 1] as Rgb, d < 0.78 ? 0 : (d - 0.78) / 0.22);
      masks.sky[y * W + x] = 1;
    }
  }
}

/** Sun with a dithered glow, drawn only over open sky (behind the mountains). */
function sun(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  buf.ellipse(266, 36, 17, 17, (x, y, nx, ny) => {
    if (!masks.sky[y * W + x]) return null;
    const d = Math.sqrt(nx * nx + ny * ny);
    if (d < 0.62) return p.sun;
    return (1 - d) * 2.4 > bayer(x, y) ? p.sunGlow : null;
  });
}

function mountains(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  const peaks: [number, number, number, number][] = [
    // peakX, peakY, left foot, right foot
    [300, 64, 236, 372],
    [228, 28, 112, 336],
  ];
  for (const [px, py, lx, rx] of peaks) {
    buf.polygon(
      [
        [lx, HORIZON + 2],
        [px, py],
        [rx, HORIZON + 2],
      ],
      (x, y) => {
        masks.sky[y * W + x] = 0;
        // A natural, jagged snow line: drips of snow running down the gullies.
        const zig = Math.abs(((x * 3) % 14) - 7) / 7;
        const snowLine = py + (HORIZON - py) * 0.28 + zig * 5 + Math.sin(x * 0.21) * 2;
        const right = x > px + (y - py) * 0.18;
        if (y < snowLine) {
          return right ? mixRgb(p.snowcap, p.mountainShade, 0.25) : p.snowcap;
        }
        if (right) return hash2(x, y, 1) > 0.97 ? p.mountain : p.mountainShade;
        const ridge = x > px - (y - py) * 0.25;
        if (ridge) return p.mountainLight;
        return hash2(x, y, 2) > 0.97 ? p.mountainLight : p.mountain;
      },
    );
  }
}

function farForest(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  for (let x = -4; x < W + 4; x += 5) {
    const h = 9 + Math.floor(hash2(x, 3) * 10);
    const base = HORIZON + 4;
    for (let y = base - h; y <= base; y++) {
      const half = ((y - (base - h)) / h) * 4 + 0.5;
      for (let i = Math.round(x - half); i <= Math.round(x + half); i++) {
        buf.set(i, y, p.farForest);
        if (buf.inBounds(i, y)) masks.sky[y * W + i] = 0;
      }
    }
  }
}

function ground(buf: PixelBuffer, p: Palette) {
  for (let y = HORIZON + 2; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = hash2(x >> 1, y, 11);
      buf.set(x, y, n > 0.86 ? p.grassLight : n < 0.14 ? p.grassDark : p.grass);
    }
  }
  // Grass tufts.
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(hash2(i, 1, 21) * W);
    const y = HORIZON + 6 + Math.floor(hash2(i, 2, 21) * (H - HORIZON - 8));
    buf.set(x, y, p.grassDark);
    buf.set(x - 1, y + 1, p.grassDark);
    buf.set(x + 1, y + 1, p.grassDark);
    buf.set(x, y - 1, p.grassLight);
  }
}

const PINES_BACK: [number, number, number][] = [
  [18, 146, 70],
  [40, 142, 58],
  [128, 146, 64],
  [150, 144, 52],
  [168, 146, 44],
  [286, 150, 60],
  [306, 146, 72],
  [330, 150, 58],
];
const PINES_FRONT: [number, number, number][] = [
  [140, 162, 54],
  [338, 168, 66],
];

/** A pine: stacked tiers, lit from the left, with snow (or a soft highlight) on top edges. */
function pine(buf: PixelBuffer, p: Palette, cx: number, base: number, h: number) {
  buf.rect(cx - 1, base - 6, 3, 7, p.trunkDark);
  const tiers = 4;
  const top = base - h;
  for (let k = 0; k < tiers; k++) {
    const ty = top + (k * h) / (tiers + 0.6);
    const bh = h / (tiers - 0.4);
    const half = 4 + (k + 1) * (h / 18);
    buf.polygon(
      [
        [cx, ty],
        [cx + half, ty + bh],
        [cx - half, ty + bh],
      ],
      (x, y) => {
        const rel = (x - cx) / half;
        const edge = y > ty + bh - 2;
        if (y < ty + 2 || (edge && hash2(x, y, 5) > 0.5)) return p.pineSnow;
        if (rel < -0.35) return p.pineLight;
        if (rel > 0.3) return p.pineDark;
        return hash2(x, y, 9) > 0.8 ? p.pineLight : p.pine;
      },
    );
  }
}

/** Round leafy trees behind the pond — cherry pink, green, orange or snowy by season. */
function deciduousGrove(buf: PixelBuffer, p: Palette) {
  const crowns: [number, number, number][] = [
    [186, 132, 16],
    [206, 124, 20],
    [230, 130, 18],
    [254, 126, 21],
    [272, 136, 15],
  ];
  for (const [cx, cy, r] of crowns) {
    buf.rect(cx - 2, cy + r - 4, 4, 18, p.trunk);
    buf.ellipse(cx, cy, r, r * 0.85, (x, y, nx, ny) => {
      const light = -nx * 0.6 - ny * 0.8;
      const n = hash2(x >> 1, y >> 1, cx) * 0.5;
      const v = light + n - 0.25;
      if (v > 0.45) return p.leafLight;
      if (v < -0.35) return p.leafDark;
      return p.leaf;
    });
  }
}

function path(buf: PixelBuffer, p: Palette) {
  const left: [number, number][] = [
    [70, 170],
    [64, 182],
    [52, 196],
    [32, 212],
    [16, 226],
  ];
  const right: [number, number][] = [
    [88, 170],
    [94, 182],
    [100, 196],
    [116, 212],
    [138, 226],
  ];
  buf.polygon([...left, ...right.reverse()], (x, y) => {
    const n = hash2(x, y, 31);
    return n > 0.9 ? p.pathLight : n < 0.1 ? p.pathDark : p.path;
  });
}

function cabin(buf: PixelBuffer, p: Palette) {
  // Stone foundation + log walls.
  buf.rect(32, 164, 84, 6, p.rock);
  for (let x = 32; x < 116; x += 5) buf.rect(x, 165, 1, 4, p.rockDark);
  for (let y = 134; y < 164; y++) {
    const c =
      y % 4 === 3
        ? p.wallDark
        : hash2(y, 4) > 0.5 && y % 4 === 0
          ? mixRgb(p.wall, p.window, 0.12)
          : p.wall;
    buf.rect(32, y, 84, 1, c);
  }
  // Windows with warm light + frame.
  for (const wx of [40, 96]) {
    buf.rect(wx - 1, 141, 11, 11, p.wallDark);
    buf.rect(wx, 142, 9, 9, p.window);
    buf.rect(wx + 4, 142, 1, 9, p.wallDark);
    buf.rect(wx, 146, 9, 1, p.wallDark);
  }
  // Door.
  buf.rect(70, 146, 14, 18, p.wallDark);
  buf.rect(71, 147, 12, 17, p.trunk);
  buf.rect(80, 155, 2, 2, p.window);
  // Roof with shingle rows, and a chimney.
  buf.rect(CHIMNEY.x - 4, CHIMNEY.y, 9, 18, p.rockDark);
  buf.rect(CHIMNEY.x - 3, CHIMNEY.y + 1, 7, 16, p.rock);
  buf.polygon(
    [
      [24, 136],
      [124, 136],
      [104, 108],
      [44, 108],
    ],
    (x, y) => {
      if (y >= 134) return p.roofDark;
      const row = (y - 108) % 4;
      if (row === 0) return p.roofDark;
      const shingle = (x + (Math.floor((y - 108) / 4) % 2) * 3) % 6 === 0;
      if (shingle) return p.roofDark;
      return hash2(x, y, 41) > 0.85 ? p.roofLight : p.roof;
    },
  );
  buf.rect(44, 107, 60, 1, p.roofLight);
}

function pondBase(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  const { cx, cy, rx, ry } = POND;
  buf.ellipse(cx, cy, rx, ry, (x, y) => {
    masks.pond[y * W + x] = 1;
    return p.water;
  });
  // Shore stones.
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (1.05 + (i / 25) * 0.9);
    const sx = cx + Math.cos(a) * (rx + 2);
    const sy = cy + Math.sin(a) * (ry + 1);
    const r = 2 + hash2(i, 5) * 2.5;
    stone(buf, p, sx, sy, r);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.15 + (i / 8) * 0.7);
    stone(buf, p, cx + Math.cos(a) * (rx + 1), cy + Math.sin(a) * (ry + 1), 2 + hash2(i, 8) * 2);
  }
}

function stone(buf: PixelBuffer, p: Palette, x: number, y: number, r: number) {
  buf.ellipse(x, y, r * 1.3, r, (_x, _y, nx, ny) =>
    ny < -0.3 && nx < 0.3 ? p.rockLight : ny > 0.4 ? p.rockDark : p.rock,
  );
}

function flowers(buf: PixelBuffer, p: Palette) {
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash2(i, 3, 51) * W);
    const y = 172 + Math.floor(hash2(i, 4, 51) * 50);
    if (inPond(x, y) || onPath(x, y)) continue;
    const c = hash2(i, 9, 51) > 0.35 ? p.bloom : p.bloom2;
    buf.set(x, y, c);
    buf.set(x + 1, y, c);
    buf.set(x, y + 1, p.grassDark);
  }
}

function inPond(x: number, y: number) {
  const { cx, cy, rx, ry } = POND;
  const nx = (x - cx) / (rx + 6);
  const ny = (y - cy) / (ry + 5);
  return nx * nx + ny * ny < 1;
}

function onPath(x: number, y: number) {
  return x > 10 && x < 140 && y > 166 && x > 70 - (y - 170) * 1.0 && x < 90 + (y - 170) * 0.9;
}

function fallenLog(buf: PixelBuffer, p: Palette) {
  buf.rect(292, 206, 56, 12, p.trunkDark);
  buf.rect(293, 207, 54, 10, p.trunk);
  for (let x = 296; x < 344; x += 7) buf.rect(x, 208 + (x % 3), 4, 1, p.trunkDark);
  buf.ellipse(292, 212, 4, 6, (_x, _y, nx, ny) =>
    nx * nx + ny * ny < 0.35 ? p.pathLight : p.path,
  );
}

/** Big trunks and overhanging canopy at the edges — the cosy "window into the woods" frame. */
function framingTrees(buf: PixelBuffer, p: Palette) {
  for (const [tx, dir] of [
    [0, 1],
    [W - 1, -1],
  ] as const) {
    // Trunk, lit on the inner side.
    for (let y = 26; y < H; y++) {
      for (let i = 0; i < 10; i++) {
        const x = tx + dir * i;
        const lit = i > 6;
        buf.set(
          x,
          y,
          lit ? p.trunk : i < 2 ? p.trunkDark : hash2(x, y >> 2, 61) > 0.82 ? p.trunkDark : p.trunk,
        );
      }
    }
    // Canopy overhanging the top corner, in the season's own leaf colours.
    for (let k = 0; k < 7; k++) {
      const cx = tx + dir * (4 + k * 11);
      const cy = 4 + (k % 3) * 8;
      buf.ellipse(cx, cy, 15, 12, (x, y, nx, ny) => {
        const v = -ny * 0.6 - nx * dir * 0.3 + hash2(x >> 1, y >> 1, 71) * 0.5 - 0.25;
        return v > 0.4 ? p.leafLight : v < -0.15 ? p.leafDark : p.leaf;
      });
    }
  }
  // One branch on the right tree, angled up into the clearing — the calendar hangs from it.
  for (let i = 0; i < 40; i++) {
    const x = W - 10 - i;
    const y = Math.round(94 - i * 0.38);
    buf.rect(x, y, 1, i < 28 ? 4 : 3, i % 9 === 0 ? p.trunkDark : p.trunk);
    buf.set(x, y + (i < 28 ? 4 : 3), p.trunkDark);
  }
  buf.ellipse(BRANCH_TIP.x - 4, BRANCH_TIP.y - 4, 7, 5, (x, y, nx, ny) =>
    -ny - nx * 0.3 + hash2(x, y, 72) * 0.5 > 0.5 ? p.leafLight : p.leaf,
  );
}

/** Props that dissolve in and out with their season (Bayer dither on the season weight). */
function seasonalProps(buf: PixelBuffer, p: Palette, weights: SeasonWeights) {
  const w = appearance(weights);
  // Spring: tulips by the cabin.
  for (const [x, c] of [
    [120, [244, 143, 177]],
    [126, [246, 199, 68]],
    [132, [244, 143, 177]],
  ] as const) {
    buf.rect(x, 170, 1, 6, [78, 154, 62], w.spring);
    buf.rect(x - 1, 167, 3, 3, c, w.spring);
  }
  // Summer: sunflowers.
  for (const [x, h] of [
    [122, 16],
    [130, 12],
  ] as const) {
    buf.rect(x, 176 - h, 1, h, [62, 138, 52], w.summer);
    buf.rect(x - 2, 172 - h, 5, 5, [246, 199, 68], w.summer);
    buf.rect(x - 1, 173 - h, 3, 3, [138, 90, 43], w.summer);
  }
  // Autumn: pumpkins by the door.
  for (const [x, r] of [
    [96, 4],
    [104, 3],
  ] as const) {
    buf.ellipse(x, 174 - r, r + 1, r, (bx, by, nx) =>
      w.autumn > bayer(bx, by) ? (nx < -0.2 ? [255, 160, 70] : [232, 112, 40]) : null,
    );
    buf.rect(x, 173 - 2 * r, 1, 2, [78, 120, 50], w.autumn);
  }
  // Winter: a snowman by the path.
  const snow: Rgb = [255, 255, 255];
  const snowShade: Rgb = [214, 228, 240];
  buf.ellipse(150, 196, 8, 7, (x, y, nx) =>
    w.winter > bayer(x, y) ? (nx > 0.4 ? snowShade : snow) : null,
  );
  buf.ellipse(150, 185, 6, 5, (x, y, nx) =>
    w.winter > bayer(x, y) ? (nx > 0.4 ? snowShade : snow) : null,
  );
  buf.rect(146, 177, 9, 2, [74, 53, 39], w.winter);
  buf.rect(148, 172, 5, 5, [74, 53, 39], w.winter);
  buf.rect(147, 184, 1, 1, [74, 53, 39], w.winter);
  buf.rect(152, 184, 1, 1, [74, 53, 39], w.winter);
  buf.rect(150, 186, 3, 1, [255, 154, 60], w.winter);
  buf.rect(144, 189, 13, 2, [224, 72, 72], w.winter);
}

/**
 * How visible a season's props and animals are: nothing below 30% season weight, fully
 * there above 70%, dissolving in between — so mid-October shows no ghostly snowman.
 */
export function appear(weight: number): number {
  return Math.max(0, Math.min(1, (weight - 0.3) / 0.4));
}

function appearance(w: SeasonWeights): SeasonWeights {
  return {
    winter: appear(w.winter),
    spring: appear(w.spring),
    summer: appear(w.summer),
    autumn: appear(w.autumn),
  };
}

// ── moving layer ─────────────────────────────────────────────────────────────

export interface FrameOptions {
  /** Seconds of scene time (already slowed when the journal is open). */
  t: number;
  particles: boolean;
  /**
   * Show the sun — only when the meadow is on its own (scene mode) or behind the journal;
   * on the home screen it would sit behind the calendar's title.
   */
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

function clouds(buf: PixelBuffer, p: Palette, masks: SceneMasks, t: number) {
  const list: [number, number, number, number][] = [
    // x, y, size, speed
    [40, 22, 1.2, 1.6],
    [150, 12, 0.9, 1.1],
    [300, 46, 1, 1.35],
    [210, 60, 0.7, 0.9],
  ];
  for (const [x0, y0, s, v] of list) {
    const span = W + 80;
    const cx = ((((x0 + t * v) % span) + span) % span) - 40;
    const puffs: [number, number, number][] = [
      [-14, 2, 8],
      [-4, -3, 10],
      [8, -1, 9],
      [17, 3, 6],
      [0, 4, 9],
    ];
    for (const [dx, dy, r] of puffs) {
      buf.ellipse(cx + dx * s, y0 + dy * s, r * s, r * s * 0.75, (x, y, _nx, ny) => {
        if (!masks.sky[y * W + x]) return null;
        return ny > 0.35 ? p.cloudShade : p.cloud;
      });
    }
  }
}

/** Mirror the scene above the water line, ripple it, and add drifting sparkles. */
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
    const age = (t * 5 + i * 9) % 45; // 0 → 45 pixels risen
    const y = CHIMNEY.y - 2 - age;
    const x = CHIMNEY.x + Math.sin((t + i) * 0.8) * 2 + age * 0.35;
    const r = 1.5 + age / 14;
    const fade = 1 - age / 45;
    buf.ellipse(x, y, r, r, (px, py) =>
      fade > bayer(px, py) ? mixRgb(p.cloud, p.cloudShade, 0.5) : null,
    );
  }
}

/** Snow, cherry petals, fireflies and falling leaves — each fading with its season. */
function seasonParticles(buf: PixelBuffer, w: SeasonWeights, t: number) {
  const fall = (
    count: number,
    seed: number,
    speed: number,
    draw: (x: number, y: number, i: number) => void,
  ) => {
    for (let i = 0; i < count; i++) {
      const vx = (hash2(i, 1, seed) - 0.5) * 6;
      const vy = speed * (0.6 + hash2(i, 2, seed) * 0.8);
      const y = (hash2(i, 3, seed) * H + t * vy) % (H + 10);
      const x = (((hash2(i, 4, seed) * W + t * vx + Math.sin(t * 1.3 + i) * 4) % W) + W) % W;
      draw(Math.round(x), Math.round(y) - 5, i);
    }
  };
  const snow: Rgb = [255, 255, 255];
  fall(Math.round(70 * w.winter), 101, 14, (x, y, i) => {
    buf.set(x, y, snow);
    if (i % 3 === 0) buf.set(x + 1, y, snow);
  });
  const petals: Rgb[] = [
    [249, 198, 211],
    [244, 163, 187],
    [255, 255, 255],
  ];
  fall(Math.round(40 * w.spring), 202, 9, (x, y, i) => {
    const c = petals[i % 3] as Rgb;
    buf.set(x, y, c);
    buf.set(x + 1, y, c);
  });
  const leaves: Rgb[] = [
    [255, 154, 60],
    [255, 201, 60],
    [140, 193, 82],
    [255, 122, 69],
  ];
  fall(Math.round(36 * w.autumn), 303, 8, (x, y, i) => {
    const c = leaves[i % 4] as Rgb;
    buf.set(x, y, c);
    buf.set(x + (Math.floor(t * 2 + i) % 2 ? 1 : -1), y + 1, c);
  });
  // Fireflies hover low over the grass and blink.
  const glow: Rgb = [255, 243, 160];
  for (let i = 0; i < Math.round(18 * w.summer); i++) {
    const on = Math.sin(t * 2.2 + i * 1.7) > 0.2;
    if (!on) continue;
    const x = Math.round(hash2(i, 5, 404) * W + Math.sin(t * 0.7 + i) * 6);
    const y = Math.round(150 + hash2(i, 6, 404) * 60 + Math.cos(t * 0.9 + i) * 4);
    buf.set(x, y, glow);
  }
}

/** Where the right framing tree's branch ends (the calendar hangs here in scene mode). */
export const BRANCH_TIP = { x: 314, y: 82 };
/** Where the picnic blanket lies in scene mode. */
export const BLANKET = { x: 128, y: 216 };
