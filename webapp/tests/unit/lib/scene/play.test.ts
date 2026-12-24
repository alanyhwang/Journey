import { describe, expect, it } from 'vitest';

import { ANIMALS } from '@/lib/scene/animals';
import { clampToGround, landingSpot, MeadowPlay, toysFor } from '@/lib/scene/play';

const cast = (...kinds: string[]) => ANIMALS.filter((a) => kinds.includes(a.kind));

function run(play: MeadowPlay, from: number, to: number) {
  const events: string[] = [];
  for (let t = from; t <= to; t += 0.05) {
    for (const e of play.update(t)) events.push(`${e.animal}:${e.event}`);
  }
  return events;
}

describe('meadow play', () => {
  it('offers toys for whoever is in the meadow (a snowball in winter)', () => {
    expect(toysFor(cast('corgi', 'frog', 'cat-nap'), 'summer')).toEqual(['ball', 'feather']);
    expect(toysFor(cast('fox', 'cat', 'bird'), 'winter')).toEqual(['snowball', 'feather', 'seed']);
    expect(toysFor(cast('squirrel', 'fawn', 'hedgehog'), 'autumn')).toEqual(['ball', 'acorn']);
    expect(toysFor([], 'spring')).toEqual([]);
  });

  it('keeps toys on the meadow floor', () => {
    expect(clampToGround({ x: -50, y: 10 })).toEqual({ x: 24, y: 172 });
  });

  it('a flung ball keeps going the way it was thrown, other toys drop where they are', () => {
    const released = { x: 150, y: 100 };
    expect(landingSpot('ball', released, { x: 100, y: 100 })).toEqual({ x: 190, y: 108 });
    expect(landingSpot('ball', released, null)).toEqual({ x: 150, y: 108 });
    expect(landingSpot('acorn', released, { x: 100, y: 100 })).toEqual(released);
  });

  it('the squirrel walks to an acorn, eats it and goes home', () => {
    const play = new MeadowPlay();
    const animals = cast('squirrel');
    expect(play.place('acorn', { x: 200, y: 200 }, animals, 0)).toBe('squirrel');
    expect(play.toysAt(0, animals)).toHaveLength(1);
    const events = run(play, 0, 10);
    expect(events).toEqual(['squirrel:wiggle']);
    expect(play.toysAt(10, animals)).toHaveLength(0);
    expect(play.positionOf(animals[0]!, 10)).toBeNull();
    expect(play.busy).toBe(false);
  });

  it('fetch: the dog chases a thrown ball and brings it back', () => {
    const play = new MeadowPlay();
    const animals = cast('corgi');
    play.place('ball', { x: 300, y: 200 }, animals, 0, { x: 100, y: 210 });
    const events = run(play, 0, 20);
    expect(events).toEqual(['corgi:pounce', 'corgi:wiggle']);
    expect(play.busy).toBe(false);
  });

  it('nobody comes for a toy whose animals are away', () => {
    const play = new MeadowPlay();
    expect(play.place('carrot', { x: 100, y: 200 }, cast('fox'), 0)).toBeNull();
    expect(play.busy).toBe(false);
  });

  it('a cat follows the feather wand and pounces when it’s close', () => {
    const play = new MeadowPlay();
    const animals = cast('siamese');
    const home = animals[0]!;
    expect(play.holdFeather({ x: home.x + 10, y: home.y - 10 }, animals, 0)).toBe('siamese');
    const events = run(play, 0, 3);
    expect(events.filter((e) => e === 'siamese:pounce').length).toBeGreaterThan(0);
    play.releaseFeather(3);
    run(play, 3, 6);
    expect(play.busy).toBe(false);
  });
});
