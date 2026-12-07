import { describe, expect, it } from 'vitest';

import { bayer, hash2, PixelBuffer } from '@/lib/pixel/buffer';
import { PALETTE_KEYS, pixelSeasonAt } from '@/lib/pixel/palettes';
import { createMasks, H, paintFrame, paintStatic, W } from '@/lib/pixel/scene';
import { drawSprite, spriteSize, type SpriteName } from '@/lib/pixel/sprites';
import { animalsForSeasons, ANIMALS, presence, visibleAnimals } from '@/lib/scene/animals';
import { dominantSeason } from '@/lib/season';
import { easeInOut, shortestArc, wrapMonth } from '@/lib/scene/palette';
import { positionOfDate, positionOfMonth } from '@/lib/scene/position';

describe('pixel palettes', () => {
  it('paints every month in its own season, mixing only at a change of season', () => {
    const jan = pixelSeasonAt(0.5);
    const feb = pixelSeasonAt(1.5);
    const oct = pixelSeasonAt(9.5);
    const nov = pixelSeasonAt(10.5);
    expect(feb.palette).toEqual(jan.palette); // February is pure winter
    expect(nov.palette).toEqual(oct.palette); // November is pure autumn
    const dec1 = pixelSeasonAt(11); // the day autumn turns to winter
    expect(dec1.palette.grass).not.toEqual(nov.palette.grass);
    expect(dec1.palette.grass).not.toEqual(jan.palette.grass);
    for (const key of PALETTE_KEYS) expect(jan.palette[key]).toHaveLength(3);
  });

  it('respects the hemisphere', () => {
    expect(pixelSeasonAt(6.5, 'southern').weights.winter).toBeCloseTo(1);
  });
});

describe('pixel painter', () => {
  const paint = (month: number) => {
    const { palette, weights } = pixelSeasonAt(month);
    const buf = new PixelBuffer(W, H);
    const masks = createMasks();
    paintStatic(buf, palette, weights, masks);
    return { buf, masks, palette, weights };
  };

  it('paints the same pixels every time (server and browser agree)', () => {
    expect(paint(3).buf.data).toEqual(paint(3).buf.data);
  });

  it('marks open sky (for clouds) and the pond (for reflections)', () => {
    const { masks } = paint(6);
    expect(masks.sky[5 * W + 180]).toBe(1); // top of the sky
    expect(masks.sky[220 * W + 180]).toBe(0); // ground
    expect(masks.pond[188 * W + 238]).toBe(1); // pond centre
  });

  it('brings the snowman only in winter', () => {
    const white = (b: PixelBuffer) => b.get(150, 196).join() === '255,255,255';
    expect(white(paint(0).buf)).toBe(true);
    expect(white(paint(6).buf)).toBe(false);
  });

  it('animates without touching the static layer', () => {
    const { buf, masks, palette, weights } = paint(0);
    const before = buf.data.slice();
    const out = new PixelBuffer(W, H);
    paintFrame(out, buf, palette, weights, masks, { t: 3.2, particles: true, sun: true });
    expect(buf.data).toEqual(before);
    expect(out.data).not.toEqual(before);
  });
});

describe('pixel buffer', () => {
  it('fills shapes and dithers with a 4×4 Bayer pattern', () => {
    const b = new PixelBuffer(8, 8);
    b.rect(0, 0, 8, 8, [10, 20, 30]);
    expect(b.get(3, 3)).toEqual([10, 20, 30]);
    const thresholds = Array.from({ length: 16 }, (_, i) => bayer(i % 4, Math.floor(i / 4)));
    expect(new Set(thresholds).size).toBe(16);
    expect(Math.min(...thresholds)).toBeGreaterThan(0);
    expect(Math.max(...thresholds)).toBeLessThan(1);
  });

  it('has stable integer noise', () => {
    expect(hash2(3, 4, 5)).toBe(hash2(3, 4, 5));
    expect(hash2(3, 4, 5)).not.toBe(hash2(4, 3, 5));
  });
});

describe('sprites', () => {
  const names: SpriteName[] = [
    'cat',
    'catNap',
    'dog',
    'bunny',
    'bird',
    'frog',
    'squirrel',
    'hedgehog',
    'fawn',
  ];

  it('are drawn with their feet on the given ground line', () => {
    for (const name of names) {
      const { w, h } = spriteSize(name);
      expect(w, name).toBeGreaterThan(5);
      const b = new PixelBuffer(40, 40);
      drawSprite(
        b,
        name,
        { a: '#ff0000', b: '#00ff00', c: '#0000ff', d: '#ff00ff', w: '#ffffff' },
        20,
        30,
      );
      let lowest = -1;
      for (let y = 0; y < 40; y++)
        for (let x = 0; x < 40; x++) if (b.data[(y * 40 + x) * 4 + 3]) lowest = y;
      expect(lowest, name).toBe(29);
      expect(h).toBeLessThan(20);
    }
  });
});

describe('animals', () => {
  it('each season has its own little cast', () => {
    for (const month of [0.5, 3.5, 6.5, 9.5]) {
      expect(
        visibleAnimals(pixelSeasonAt(month).weights).length,
        `month ${month}`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('come from the dominant season, so every month has a full cast', () => {
    expect(dominantSeason(pixelSeasonAt(1.5).weights)).toBe('winter');
    expect(dominantSeason(pixelSeasonAt(2.5).weights)).toBe('spring');
    expect(dominantSeason(pixelSeasonAt(10.5).weights)).toBe('autumn');
    for (let month = 0.5; month < 12; month++) {
      const cast = animalsForSeasons([dominantSeason(pixelSeasonAt(month).weights)]);
      expect(cast.length, `month ${month}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('weigh in with their seasons and stand inside the scene', () => {
    const fox = ANIMALS.find((a) => a.kind === 'fox');
    if (!fox) throw new Error('no fox');
    expect(presence(fox, pixelSeasonAt(1.5).weights)).toBe(1);
    expect(presence(fox, pixelSeasonAt(2).weights)).toBeCloseTo(0.5); // Mar 1
    expect(presence(fox, pixelSeasonAt(6.5).weights)).toBe(0);
    for (const a of ANIMALS) {
      expect(a.x).toBeGreaterThan(0);
      expect(a.x).toBeLessThan(W);
      expect(a.y).toBeLessThanOrEqual(H);
    }
  });
});

describe('season travel', () => {
  it('goes the short way round the year and eases smoothly', () => {
    expect(shortestArc(11, 0)).toBe(1);
    expect(shortestArc(0, 11)).toBe(-1);
    expect(shortestArc(3, 9)).toBe(6);
    expect(wrapMonth(-0.5)).toBeCloseTo(11.5);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it('maps dates and months into the year', () => {
    expect(positionOfDate('2026-01-01')).toBe(0);
    expect(positionOfDate('2026-03-31')).toBeCloseTo(2 + 30 / 31);
    expect(positionOfMonth('2026-12')).toBe(11.5);
  });
});
