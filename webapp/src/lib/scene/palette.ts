export function wrapMonth(position: number): number {
  return ((position % 12) + 12) % 12;
}

export function shortestArc(from: number, to: number): number {
  const d = wrapMonth(to - from);
  return d > 6 ? d - 12 : d;
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
