/**
 * Season travel helpers for the meadow (plan §4.2). Colours live in
 * `@/lib/pixel/palettes`; these decide *how* the scene moves between seasons.
 */

/** Wraps a month position into [0, 12). */
export function wrapMonth(position: number): number {
  return ((position % 12) + 12) % 12;
}

/**
 * Signed distance from `from` to `to` going the short way round the year
 * (Dec → Jan is +1 month, not −11), so flips travel through neighbouring seasons.
 */
export function shortestArc(from: number, to: number): number {
  const d = wrapMonth(to - from);
  return d > 6 ? d - 12 : d;
}

/** Smooth ease for the blend animation. */
export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
