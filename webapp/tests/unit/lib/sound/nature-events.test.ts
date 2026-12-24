import { describe, expect, it } from 'vitest';

import { eventsIn } from '@/lib/sound/nature-events';

describe('nature event scheduling', () => {
  it('stays silent when its season is away', () => {
    expect(eventsIn(10, 9, 0, () => 0)).toBe(0);
  });

  it('always plays the whole events and leaves the remainder to chance', () => {
    expect(eventsIn(1, 2.5, 1, () => 0.9)).toBe(2);
    expect(eventsIn(1, 2.5, 1, () => 0.1)).toBe(3);
  });

  it('thins out with the season weight', () => {
    expect(eventsIn(1, 10, 0.5, () => 0.9)).toBe(5);
  });
});
