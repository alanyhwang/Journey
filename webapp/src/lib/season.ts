/**
 * Season blending (plan §4.2).
 *
 * Each season has a "peak" month (northern hemisphere): Jan = winter, Apr = spring,
 * Jul = summer, Oct = autumn. Months in between are a linear blend of the two
 * neighbouring seasons, e.g. Feb = ⅔ winter + ⅓ spring. Fractional month positions
 * (day-level precision, animations) blend continuously.
 */

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type Season = (typeof SEASONS)[number];
export type Hemisphere = 'northern' | 'southern';
export type SeasonWeights = Record<Season, number>;

export interface SeasonBlend {
  /** The season being blended away from. */
  from: Season;
  /** The season being blended towards. */
  to: Season;
  /** 0 → fully `from`, 1 → fully `to`. */
  t: number;
  weights: SeasonWeights;
}

/**
 * @param monthPosition 0-based month, may be fractional (0 = Jan 1st-ish peak winter, 11.5 = mid-Dec).
 */
export function seasonBlend(
  monthPosition: number,
  hemisphere: Hemisphere = 'northern',
): SeasonBlend {
  const shifted = hemisphere === 'southern' ? monthPosition + 6 : monthPosition;
  const pos = ((shifted % 12) + 12) % 12; // wrap into [0, 12)
  const segment = Math.floor(pos / 3); // 0 winter→spring, 1 spring→summer, 2 summer→autumn, 3 autumn→winter
  const t = (pos - segment * 3) / 3;
  const from = SEASONS[segment] as Season;
  const to = SEASONS[(segment + 1) % 4] as Season;

  const weights: SeasonWeights = { winter: 0, spring: 0, summer: 0, autumn: 0 };
  weights[from] += 1 - t;
  weights[to] += t;

  return { from, to, t, weights };
}

/** Month position for a calendar date, with day-level precision (Mar 1 is more wintry than Mar 30). */
export function monthPositionOf(date: Date): number {
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return date.getMonth() + (date.getDate() - 1) / daysInMonth;
}

/** Linear blend between two `#rrggbb` colours. */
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
