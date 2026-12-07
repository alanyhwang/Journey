import type { SpriteColors, SpriteName } from '@/lib/pixel/sprites';
import type { Season, SeasonWeights } from '@/lib/season';
import type { SoundName } from '@/lib/sound/engine';

/**
 * Who lives in the meadow, and when (plan §4.3). Each animal belongs to one or more seasons
 * and fades in/out with them. Positions are in the pixel scene (360×225): x = centre,
 * y = the ground line under its feet.
 */
export type AnimalKind =
  | 'bunny'
  | 'bird'
  | 'siamese'
  | 'cat-nap'
  | 'corgi'
  | 'frog'
  | 'squirrel'
  | 'fawn'
  | 'hedgehog'
  | 'fox'
  | 'cat';

/** One-off things an animal can do now and then, or when clicked. */
export type AnimalEvent = 'hop' | 'wiggle' | 'look' | 'run' | 'pounce';

export interface AnimalSpec {
  kind: AnimalKind;
  label: string;
  seasons: Season[];
  sprite: SpriteName;
  colors: SpriteColors;
  x: number;
  y: number;
  /** Faces left instead of right. */
  flip?: boolean;
  events: AnimalEvent[];
  reaction: AnimalEvent;
  sound: SoundName;
}

const ORANGE: SpriteColors = { a: '#F0A04B', b: '#FCE3C4', c: '#E7837E' };

export const ANIMALS: AnimalSpec[] = [
  // Spring
  {
    kind: 'bunny',
    label: 'Bunny',
    seasons: ['spring'],
    sprite: 'bunny',
    colors: { a: '#F7F2EA', b: '#FFFFFF', c: '#F4B6C2', w: '#FFFFFF' },
    x: 176,
    y: 214,
    events: ['hop', 'look'],
    reaction: 'hop',
    sound: 'boop',
  },
  {
    kind: 'siamese',
    label: 'Siamese cat',
    seasons: ['spring'],
    sprite: 'cat',
    colors: { a: '#F4E8D4', b: '#FFF8EC', c: '#3B2A22', e: '#3D7FC4' },
    x: 104,
    y: 176,
    events: ['look', 'wiggle'],
    reaction: 'wiggle',
    sound: 'purr',
  },
  {
    kind: 'bird',
    label: 'Little bird',
    seasons: ['spring', 'winter'],
    sprite: 'bird',
    colors: { a: '#A86B3C', b: '#F08A5D', c: '#F6C744' },
    x: 318,
    y: 207,
    events: ['hop', 'look'],
    reaction: 'hop',
    sound: 'chirp',
  },
  // Summer
  {
    kind: 'cat-nap',
    label: 'Napping orange cat',
    seasons: ['summer'],
    sprite: 'catNap',
    colors: ORANGE,
    x: 104,
    y: 176,
    events: ['wiggle'],
    reaction: 'wiggle',
    sound: 'purr',
  },
  {
    kind: 'corgi',
    label: 'Corgi',
    seasons: ['summer'],
    sprite: 'dog',
    colors: { a: '#E39B4F', b: '#FFF8EC', c: '#F07F86' },
    x: 172,
    y: 216,
    events: ['run', 'hop'],
    reaction: 'hop',
    sound: 'yip',
  },
  {
    kind: 'frog',
    label: 'Frog',
    seasons: ['summer'],
    sprite: 'frog',
    colors: { a: '#8CC152', b: '#6FAE5B', w: '#FFFFFF' },
    x: 300,
    y: 196,
    events: ['hop'],
    reaction: 'hop',
    sound: 'boop',
  },
  // Autumn
  {
    kind: 'squirrel',
    label: 'Squirrel',
    seasons: ['autumn'],
    sprite: 'squirrel',
    colors: { a: '#C7743A', b: '#F6DDBF', c: '#3A2A1E' },
    x: 320,
    y: 207,
    events: ['hop', 'look'],
    reaction: 'hop',
    sound: 'squeak',
  },
  {
    kind: 'fawn',
    label: 'Fawn',
    seasons: ['autumn'],
    sprite: 'fawn',
    colors: { a: '#C98A55', b: '#FFF8EC', c: '#3A2A1E' },
    x: 284,
    y: 166,
    flip: true,
    events: ['look', 'wiggle'],
    reaction: 'look',
    sound: 'boop',
  },
  {
    kind: 'hedgehog',
    label: 'Hedgehog',
    seasons: ['autumn'],
    sprite: 'hedgehog',
    colors: { d: '#8A6A4F', b: '#F2DEC2', c: '#3A2A1E' },
    x: 176,
    y: 214,
    events: ['wiggle'],
    reaction: 'wiggle',
    sound: 'squeak',
  },
  // Winter
  {
    kind: 'fox',
    label: 'Fox',
    seasons: ['winter'],
    sprite: 'cat',
    colors: { a: '#F07F3C', b: '#FFF8EC', c: '#3A2A1E' },
    x: 186,
    y: 216,
    events: ['pounce', 'look'],
    reaction: 'pounce',
    sound: 'yip',
  },
  {
    kind: 'cat',
    label: 'Orange cat',
    seasons: ['winter'],
    sprite: 'cat',
    colors: ORANGE,
    x: 104,
    y: 176,
    events: ['look', 'wiggle'],
    reaction: 'wiggle',
    sound: 'purr',
  },
];

/** How present an animal is (0–1) for the current season blend. */
export function presence(animal: AnimalSpec, weights: SeasonWeights): number {
  return Math.min(
    1,
    animal.seasons.reduce((sum, s) => sum + weights[s], 0),
  );
}

/** Animals worth drawing (fully faded-out ones are skipped). */
export function visibleAnimals(weights: SeasonWeights, threshold = 0.02): AnimalSpec[] {
  return ANIMALS.filter((a) => presence(a, weights) > threshold);
}

/** Animals belonging to any of the given (present) seasons. */
export function animalsForSeasons(seasons: readonly Season[]): AnimalSpec[] {
  return ANIMALS.filter((animal) => animal.seasons.some((s) => seasons.includes(s)));
}
