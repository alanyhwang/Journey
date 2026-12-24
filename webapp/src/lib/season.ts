export const SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type Season = (typeof SEASONS)[number];
export type Hemisphere = 'northern' | 'southern';
export type SeasonWeights = Record<Season, number>;

export interface SeasonBlend {
  from: Season;
  to: Season;
  t: number;
  weights: SeasonWeights;
}

const WINTER_START = 11;
export const BLEND_HALF_WIDTH = 0.1;

export function seasonBlend(
  monthPosition: number,
  hemisphere: Hemisphere = 'northern',
): SeasonBlend {
  const shifted = hemisphere === 'southern' ? monthPosition + 6 : monthPosition;
  const q = (((shifted - WINTER_START) % 12) + 12) % 12;
  const segment = Math.floor(q / 3);
  const into = q - segment * 3;
  const current = SEASONS[segment] as Season;
  const next = SEASONS[(segment + 1) % 4] as Season;
  const previous = SEASONS[(segment + 3) % 4] as Season;

  let from = current;
  let to = next;
  let t = 0;
  if (into < BLEND_HALF_WIDTH) {
    from = previous;
    to = current;
    t = 0.5 + into / (2 * BLEND_HALF_WIDTH);
  } else if (into > 3 - BLEND_HALF_WIDTH) {
    t = (into - (3 - BLEND_HALF_WIDTH)) / (2 * BLEND_HALF_WIDTH);
  }

  const weights: SeasonWeights = { winter: 0, spring: 0, summer: 0, autumn: 0 };
  weights[from] += 1 - t;
  weights[to] += t;

  return { from, to, t, weights };
}

export function dominantSeason(weights: SeasonWeights): Season {
  return SEASONS.reduce((best, s) => (weights[s] > weights[best] ? s : best));
}

export function monthPositionOf(date: Date): number {
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return date.getMonth() + (date.getDate() - 1) / daysInMonth;
}

export function mixHex(a: string, b: string, t: number): string {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ca = parse(a);
  const cb = parse(b);
  return (
    '#' +
    ca
      .map((v, i) => Math.round(v + ((cb[i] as number) - v) * t))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}
