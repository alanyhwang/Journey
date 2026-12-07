/**
 * Season blending (plan §4.2).
 *
 * Calendar seasons (northern hemisphere): winter = Dec–Feb, spring = Mar–May,
 * summer = Jun–Aug, autumn = Sep–Nov. Every month shows its own season in full; only the
 * few days around a change of season (Dec 1, Mar 1, Jun 1, Sep 1, ±BLEND_HALF_WIDTH)
 * blend the two, so month flips that cross a season still glide instead of jumping.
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

/** Winter starts on Dec 1 (month position 11); each season lasts three months. */
const WINTER_START = 11;
/** Half the blend window around a season change, in months (~3 days). */
export const BLEND_HALF_WIDTH = 0.1;

/**
 * @param monthPosition 0-based month, may be fractional (0 = Jan 1, 0.5 = mid-January,
 * 11.5 = mid-December).
 */
export function seasonBlend(
  monthPosition: number,
  hemisphere: Hemisphere = 'northern',
): SeasonBlend {
  const shifted = hemisphere === 'southern' ? monthPosition + 6 : monthPosition;
  const q = (((shifted - WINTER_START) % 12) + 12) % 12; // 0 = Dec 1, wraps into [0, 12)
  const segment = Math.floor(q / 3);
  const into = q - segment * 3; // months into this season, [0, 3)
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

/**
 * The season in charge of a blend: its animals and props are on stage, always drawn in
 * full (never a faded mix). Ties go to the earlier season in SEASONS.
 */
export function dominantSeason(weights: SeasonWeights): Season {
  return SEASONS.reduce((best, s) => (weights[s] > weights[best] ? s : best));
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
