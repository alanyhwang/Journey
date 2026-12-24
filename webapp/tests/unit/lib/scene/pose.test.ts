import { describe, expect, it } from 'vitest';

import { ANIMALS } from '@/lib/scene/animals';
import { hasEnded, poseOf } from '@/lib/scene/pose';

const corgi = ANIMALS.find((a) => a.kind === 'corgi')!;

describe('animal poses', () => {
  it('jump up at the middle of a hop and land again', () => {
    const hop = { event: 'hop', start: 0 } as const;
    expect(poseOf(corgi, 0, 0.35, hop).dy).toBe(-7);
    expect(poseOf(corgi, 0, 0.7, hop).dy).toBeCloseTo(0);
  });

  it('run off to the left, then come back facing the usual way', () => {
    const run = { event: 'run', start: 0 } as const;
    expect(poseOf(corgi, 0, 1, run)).toMatchObject({ flip: true });
    expect(poseOf(corgi, 0, 1.3, run)).toMatchObject({ dx: -40, flip: false });
    expect(poseOf(corgi, 0, 2.6, run).dx).toBe(0);
  });

  it('end once their time is up', () => {
    expect(hasEnded({ event: 'look', start: 1 }, 2)).toBe(false);
    expect(hasEnded({ event: 'look', start: 1 }, 2.5)).toBe(true);
  });
});
