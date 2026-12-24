import type { AnimalKind } from './animals';

const MIN_MOVE_PX = 4;
const TURNS_PER_STROKE = 4;
const STROKES_TO_LOAF = 5;

export type StrokeResult = 'nothing' | 'purr' | 'fall-asleep';

interface Stroking {
  lastX: number;
  direction: number;
  turns: number;
  strokes: number;
}

export class CatStrokes {
  private byCat = new Map<AnimalKind, Stroking>();

  move(cat: AnimalKind, x: number): StrokeResult {
    const s = this.byCat.get(cat);
    if (!s) {
      this.byCat.set(cat, { lastX: x, direction: 0, turns: 0, strokes: 0 });
      return 'nothing';
    }
    const dx = x - s.lastX;
    if (Math.abs(dx) < MIN_MOVE_PX) return 'nothing';
    const direction = Math.sign(dx);
    if (s.direction !== 0 && direction !== s.direction) s.turns++;
    s.direction = direction;
    s.lastX = x;
    if (s.turns < TURNS_PER_STROKE) return 'nothing';
    s.turns = 0;
    s.strokes++;
    if (s.strokes < STROKES_TO_LOAF || cat === 'cat-nap') return 'purr';
    s.strokes = 0;
    return 'fall-asleep';
  }
}
