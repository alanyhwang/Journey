import { describe, expect, it } from 'vitest';

import type { AnimalKind } from '@/lib/scene/animals';
import { CatStrokes } from '@/lib/scene/cat-strokes';

const rubBackAndForth = (strokes: CatStrokes, cat: AnimalKind, moves: number) =>
  Array.from({ length: moves }, (_, i) => strokes.move(cat, i % 2 ? 20 : 0)).filter(
    (result) => result !== 'nothing',
  );

describe('stroking a cat', () => {
  it('purrs after a few changes of direction, then falls asleep on the fifth stroke', () => {
    expect(rubBackAndForth(new CatStrokes(), 'siamese', 23)).toEqual([
      'purr',
      'purr',
      'purr',
      'purr',
      'fall-asleep',
    ]);
  });

  it('never puts the napping cat to sleep again', () => {
    expect(new Set(rubBackAndForth(new CatStrokes(), 'cat-nap', 60))).toEqual(new Set(['purr']));
  });

  it('ignores a pointer passing over in one direction and tiny jitters', () => {
    const strokes = new CatStrokes();
    const passing = Array.from({ length: 30 }, (_, i) => strokes.move('cat', i * 10));
    const jitter = Array.from({ length: 30 }, (_, i) => strokes.move('cat', 290 + (i % 2) * 3));
    expect(new Set([...passing, ...jitter])).toEqual(new Set(['nothing']));
  });
});
