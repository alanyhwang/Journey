const UINT32_RANGE = 4294967296;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  };
}

export interface SeededRandom {
  next(): number;
  integerBetween(low: number, high: number): number;
  pick<T>(items: T[]): T;
  pickWeighted<T>(weightedItems: [T, number][]): T;
  drawWithoutRepeats<T>(items: T[]): () => T;
}

export function createSeededRandom(seed: number): SeededRandom {
  const next = mulberry32(seed);

  function shuffled<T>(items: T[]): T[] {
    const pile = [...items];
    for (let i = pile.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [pile[i], pile[j]] = [pile[j]!, pile[i]!];
    }
    return pile;
  }

  return {
    next,
    integerBetween: (low, high) => low + Math.floor(next() * (high - low + 1)),
    pick: (items) => items[Math.floor(next() * items.length)]!,
    pickWeighted(weightedItems) {
      const totalWeight = weightedItems.reduce((sum, [, weight]) => sum + weight, 0);
      let remaining = next() * totalWeight;
      for (const [item, weight] of weightedItems) {
        remaining -= weight;
        if (remaining < 0) return item;
      }
      return weightedItems.at(-1)![0];
    },
    drawWithoutRepeats(items) {
      let pile: typeof items = [];
      return () => {
        if (pile.length === 0) pile = shuffled(items);
        return pile.pop()!;
      };
    },
  };
}
