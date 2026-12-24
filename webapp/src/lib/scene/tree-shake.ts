import { hash2, type PixelBuffer, type Rgb } from '@/lib/pixel/buffer';
import { H, W } from '@/lib/pixel/geometry';
import { drawSprite } from '@/lib/pixel/sprites';
import type { Season } from '@/lib/season';

const SHAKE_S = 2.6;
const FALLING_PIECES = 46;
const SQUIRREL_PEEKS = { from: 0.3, until: 2.1 };
const SQUIRREL_COLORS = { a: '#C7743A', b: '#F6DDBF', c: '#3A2A1E' };

const SHAKEN_LOOSE: Record<Season, Rgb[]> = {
  winter: [
    [255, 255, 255],
    [214, 228, 240],
  ],
  spring: [
    [249, 198, 211],
    [244, 163, 187],
    [255, 255, 255],
  ],
  summer: [
    [111, 174, 91],
    [140, 193, 82],
  ],
  autumn: [
    [255, 154, 60],
    [255, 201, 60],
    [232, 112, 40],
  ],
};

export function drawTreeShake(out: PixelBuffer, season: Season, elapsed: number): void {
  if (elapsed < 0 || elapsed >= SHAKE_S) return;
  drawFallingPieces(out, SHAKEN_LOOSE[season], elapsed);
  if (elapsed > SQUIRREL_PEEKS.from && elapsed < SQUIRREL_PEEKS.until) {
    drawPeekingSquirrel(out, elapsed - SQUIRREL_PEEKS.from);
  }
}

function drawFallingPieces(out: PixelBuffer, colors: Rgb[], elapsed: number) {
  for (let i = 0; i < FALLING_PIECES; i++) {
    const startX = W - 70 + hash2(i, 1, 9) * 70;
    const startY = hash2(i, 2, 9) * 60;
    const fallSpeed = 28 + hash2(i, 3, 9) * 30;
    const x = Math.round(startX + Math.sin(elapsed * 3 + i) * 4 - elapsed * 6);
    const y = Math.round(startY + elapsed * fallSpeed);
    if (y < H) out.set(x, y, colors[i % colors.length]!);
  }
}

function drawPeekingSquirrel(out: PixelBuffer, peeking: number) {
  const leanOut = Math.round(Math.min(1, peeking * 4) * 4);
  drawSprite(out, 'squirrel', SQUIRREL_COLORS, W - 14 - leanOut, 122, { flip: true });
}
