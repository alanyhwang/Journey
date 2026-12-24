import { dominantSeason, type SeasonWeights } from '@/lib/season';

import { hash2, mixRgb, type PixelBuffer, type Rgb } from './buffer';
import { BRANCH_TIP, CHIMNEY, H, HORIZON, inPond, POND, W, type SceneMasks } from './geometry';
import type { Palette } from './palettes';
import { paintSeasonalProps } from './seasonal-props';

const SOLID_SKY_BAND = 0.78;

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
  for (const [x, base, h] of PINES_BEHIND_CABIN) pine(buf, p, x, base, h);
  path(buf, p);
  cabin(buf, p);
  pondBase(buf, p, masks);
  for (const [x, base, h] of PINES_BEFORE_POND) pine(buf, p, x, base, h);
  flowers(buf, p);
  paintSeasonalProps(buf, dominantSeason(w));
  fallenLog(buf, p);
  framingTrees(buf, p);
}

function sky(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  const bands = [p.sky0, p.sky1, p.sky2, p.sky3];
  for (let y = 0; y < HORIZON; y++) {
    const t = (y / HORIZON) * (bands.length - 1);
    const i = Math.min(bands.length - 2, Math.floor(t));
    for (let x = 0; x < W; x++) {
      const intoBand = t - i;
      const blend = Math.max(0, (intoBand - SOLID_SKY_BAND) / (1 - SOLID_SKY_BAND));
      buf.setDither(x, y, bands[i] as Rgb, bands[i + 1] as Rgb, blend);
      masks.sky[y * W + x] = 1;
    }
  }
}

function mountains(buf: PixelBuffer, p: Palette, masks: SceneMasks) {
  const peaks = [
    { px: 300, py: 64, leftFoot: 236, rightFoot: 372 },
    { px: 228, py: 28, leftFoot: 112, rightFoot: 336 },
  ];
  for (const { px, py, leftFoot, rightFoot } of peaks) {
    buf.polygon(
      [
        [leftFoot, HORIZON + 2],
        [px, py],
        [rightFoot, HORIZON + 2],
      ],
      (x, y) => {
        masks.sky[y * W + x] = 0;
        const jag = Math.abs(((x * 3) % 14) - 7) / 7;
        const snowLine = py + (HORIZON - py) * 0.28 + jag * 5 + Math.sin(x * 0.21) * 2;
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
  grassTufts(buf, p);
}

function grassTufts(buf: PixelBuffer, p: Palette) {
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(hash2(i, 1, 21) * W);
    const y = HORIZON + 6 + Math.floor(hash2(i, 2, 21) * (H - HORIZON - 8));
    buf.set(x, y, p.grassDark);
    buf.set(x - 1, y + 1, p.grassDark);
    buf.set(x + 1, y + 1, p.grassDark);
    buf.set(x, y - 1, p.grassLight);
  }
}

const PINES_BEHIND_CABIN: [number, number, number][] = [
  [18, 146, 70],
  [40, 142, 58],
  [128, 146, 64],
  [150, 144, 52],
  [168, 146, 44],
  [286, 150, 60],
  [306, 146, 72],
  [330, 150, 58],
];
const PINES_BEFORE_POND: [number, number, number][] = [
  [140, 162, 54],
  [338, 168, 66],
];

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
  logWalls(buf, p);
  litWindows(buf, p);
  door(buf, p);
  chimney(buf, p);
  shingleRoof(buf, p);
}

function logWalls(buf: PixelBuffer, p: Palette) {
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
}

function litWindows(buf: PixelBuffer, p: Palette) {
  for (const wx of [40, 96]) {
    buf.rect(wx - 1, 141, 11, 11, p.wallDark);
    buf.rect(wx, 142, 9, 9, p.window);
    buf.rect(wx + 4, 142, 1, 9, p.wallDark);
    buf.rect(wx, 146, 9, 1, p.wallDark);
  }
}

function door(buf: PixelBuffer, p: Palette) {
  buf.rect(70, 146, 14, 18, p.wallDark);
  buf.rect(71, 147, 12, 17, p.trunk);
  buf.rect(80, 155, 2, 2, p.window);
}

function chimney(buf: PixelBuffer, p: Palette) {
  buf.rect(CHIMNEY.x - 4, CHIMNEY.y, 9, 18, p.rockDark);
  buf.rect(CHIMNEY.x - 3, CHIMNEY.y + 1, 7, 16, p.rock);
}

function shingleRoof(buf: PixelBuffer, p: Palette) {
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
  shoreStones(buf, p);
}

function shoreStones(buf: PixelBuffer, p: Palette) {
  const { cx, cy, rx, ry } = POND;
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

function framingTrees(buf: PixelBuffer, p: Palette) {
  for (const [tx, dir] of [
    [0, 1],
    [W - 1, -1],
  ] as const) {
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
    for (let k = 0; k < 7; k++) {
      const cx = tx + dir * (4 + k * 11);
      const cy = 4 + (k % 3) * 8;
      buf.ellipse(cx, cy, 15, 12, (x, y, nx, ny) => {
        const v = -ny * 0.6 - nx * dir * 0.3 + hash2(x >> 1, y >> 1, 71) * 0.5 - 0.25;
        return v > 0.4 ? p.leafLight : v < -0.15 ? p.leafDark : p.leaf;
      });
    }
  }
  calendarBranch(buf, p);
}

function calendarBranch(buf: PixelBuffer, p: Palette) {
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
