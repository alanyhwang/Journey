import type { Season } from '@/lib/season';

import type { PixelBuffer, Rgb } from './buffer';

const TULIP_STEM: Rgb = [78, 154, 62];
const TULIP_PINK: Rgb = [244, 143, 177];
const GOLD: Rgb = [246, 199, 68];
const SUNFLOWER_STEM: Rgb = [62, 138, 52];
const SUNFLOWER_SEEDS: Rgb = [138, 90, 43];
const PUMPKIN: Rgb = [232, 112, 40];
const PUMPKIN_LIGHT: Rgb = [255, 160, 70];
const PUMPKIN_STEM: Rgb = [78, 120, 50];
const SNOW: Rgb = [255, 255, 255];
const SNOW_SHADE: Rgb = [214, 228, 240];
const COAL: Rgb = [74, 53, 39];
const CARROT: Rgb = [255, 154, 60];
const SCARF: Rgb = [224, 72, 72];

const PAINT_PROPS: Record<Season, (buf: PixelBuffer) => void> = {
  spring: tulips,
  summer: sunflowers,
  autumn: pumpkins,
  winter: snowman,
};

export function paintSeasonalProps(buf: PixelBuffer, season: Season): void {
  PAINT_PROPS[season](buf);
}

function tulips(buf: PixelBuffer) {
  for (const [x, petals] of [
    [120, TULIP_PINK],
    [126, GOLD],
    [132, TULIP_PINK],
  ] as const) {
    buf.rect(x, 170, 1, 6, TULIP_STEM);
    buf.rect(x - 1, 167, 3, 3, petals);
  }
}

function sunflowers(buf: PixelBuffer) {
  for (const [x, height] of [
    [122, 16],
    [130, 12],
  ] as const) {
    buf.rect(x, 176 - height, 1, height, SUNFLOWER_STEM);
    buf.rect(x - 2, 172 - height, 5, 5, GOLD);
    buf.rect(x - 1, 173 - height, 3, 3, SUNFLOWER_SEEDS);
  }
}

function pumpkins(buf: PixelBuffer) {
  for (const [x, r] of [
    [96, 4],
    [104, 3],
  ] as const) {
    buf.ellipse(x, 174 - r, r + 1, r, (_x, _y, nx) => (nx < -0.2 ? PUMPKIN_LIGHT : PUMPKIN));
    buf.rect(x, 173 - 2 * r, 1, 2, PUMPKIN_STEM);
  }
}

function snowman(buf: PixelBuffer) {
  const litFromLeft = (_x: number, _y: number, nx: number) => (nx > 0.4 ? SNOW_SHADE : SNOW);
  buf.ellipse(150, 196, 8, 7, litFromLeft);
  buf.ellipse(150, 185, 6, 5, litFromLeft);
  topHat(buf);
  buf.rect(147, 184, 1, 1, COAL);
  buf.rect(152, 184, 1, 1, COAL);
  buf.rect(150, 186, 3, 1, CARROT);
  buf.rect(144, 189, 13, 2, SCARF);
}

function topHat(buf: PixelBuffer) {
  buf.rect(146, 177, 9, 2, COAL);
  buf.rect(148, 172, 5, 5, COAL);
}
