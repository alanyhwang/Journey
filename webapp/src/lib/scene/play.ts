import type { InteractionKind } from '@journey/backend/shared';

import type { ToyKind } from '@/lib/pixel/props';
import { inPond, POND } from '@/lib/pixel/scene';
import type { Season } from '@/lib/season';

import type { AnimalEvent, AnimalKind, AnimalSpec } from './animals';

/**
 * Meadow mini-interactions (plan §4.3): toys from the basket, and the animals that come to
 * play with them. Pure state + time, no DOM, so it's easy to test; PixelMeadow draws it.
 * Positions are in the 360×225 pixel scene (y = the ground line under feet / toy).
 */

export interface Point {
  x: number;
  y: number;
}

/** What each toy does, and who comes for it (the first of them in the meadow). */
export const TOY_RULES: Record<
  ToyKind,
  {
    label: string;
    animals: AnimalKind[];
    act: AnimalEvent;
    /** Eaten (gone) after the animal reaches it. */
    eaten: boolean;
    /** Brought back to where it was thrown from. */
    fetch: boolean;
    interaction: InteractionKind;
  }
> = {
  ball: {
    label: 'Ball',
    animals: ['corgi', 'siamese', 'bunny', 'hedgehog', 'squirrel', 'fawn'],
    act: 'pounce',
    eaten: false,
    fetch: true,
    interaction: 'throw_ball',
  },
  snowball: {
    label: 'Snowball',
    animals: ['fox', 'cat'],
    act: 'pounce',
    eaten: false,
    fetch: true,
    interaction: 'throw_ball',
  },
  acorn: {
    label: 'Acorn',
    animals: ['squirrel', 'hedgehog'],
    act: 'wiggle',
    eaten: true,
    fetch: false,
    interaction: 'feed_squirrel',
  },
  carrot: {
    label: 'Carrot',
    animals: ['bunny'],
    act: 'wiggle',
    eaten: true,
    fetch: false,
    interaction: 'feed_bunny',
  },
  feather: {
    label: 'Feather wand',
    animals: ['siamese', 'cat', 'cat-nap'],
    act: 'pounce',
    eaten: false,
    fetch: false,
    interaction: 'feather',
  },
  seed: {
    label: 'Bird seed',
    animals: ['bird'],
    act: 'hop',
    eaten: true,
    fetch: false,
    interaction: 'bird_seed',
  },
};

/** Which toys the basket offers for this cast (the ball is a snowball in winter). */
export function toysFor(cast: AnimalSpec[], season: Season): ToyKind[] {
  const here = new Set(cast.map((a) => a.kind));
  return (Object.keys(TOY_RULES) as ToyKind[]).filter((toy) => {
    if (toy === 'ball' && season === 'winter') return false;
    if (toy === 'snowball' && season !== 'winter') return false;
    return TOY_RULES[toy].animals.some((a) => here.has(a));
  });
}

/** Keep toys on the meadow floor (not in the sky, the trees, the pond or off the edges). */
export const GROUND = { minX: 24, maxX: 336, minY: 172, maxY: 220 };
export function clampToGround(p: Point): Point {
  const x = Math.round(Math.min(GROUND.maxX, Math.max(GROUND.minX, p.x)));
  let y = Math.round(Math.min(GROUND.maxY, Math.max(GROUND.minY, p.y)));
  // Landed in the pond? It rolls out onto the bank in front.
  if (inPond(x, y)) y = Math.min(GROUND.maxY, POND.cy + POND.ry + 7);
  return { x, y };
}

const WALK = 48; // scene px per second
const ACT_S = 1.2;
const FLIGHT_S = 0.6;
const REST_S = 3;

type Phase = 'go' | 'act' | 'carry' | 'back';

interface Visit {
  animal: AnimalKind;
  home: Point;
  phase: Phase;
  from: Point;
  to: Point;
  start: number;
  toy: Toy | null;
  /** For fetch: where to bring the toy. */
  returnTo: Point | null;
}

export interface Toy {
  id: number;
  kind: ToyKind;
  at: Point;
  /** Thrown: flying from → at until start + FLIGHT_S. */
  flight: { from: Point; start: number } | null;
  /** Gone after this time (a dropped ball rests a moment, then goes back in the basket). */
  until: number | null;
  /** Carried in an animal's mouth. */
  carriedBy: AnimalKind | null;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

export class MeadowPlay {
  private visits = new Map<AnimalKind, Visit>();
  private toys: Toy[] = [];
  private ids = 0;
  /** The feather wand while it's held (the cat follows it). */
  private feather: { at: Point; animal: AnimalKind; lastPounce: number } | null = null;
  shakeStart = -Infinity;

  /** Throw / drop a toy. Returns the animal coming for it, or null if nobody can. */
  place(
    kind: ToyKind,
    target: Point,
    cast: AnimalSpec[],
    now: number,
    from: Point | null = null,
  ): AnimalKind | null {
    const animal = this.responder(kind, cast);
    if (!animal) return null;
    const at = clampToGround(target);
    const toy: Toy = {
      id: ++this.ids,
      kind,
      at,
      flight: from ? { from, start: now } : null,
      until: null,
      carriedBy: null,
    };
    this.toys.push(toy);
    const rules = TOY_RULES[kind];
    const pos = this.positionOf(animal, now) ?? { x: animal.x, y: animal.y };
    this.visits.set(animal.kind, {
      animal: animal.kind,
      home: { x: animal.x, y: animal.y },
      phase: 'go',
      from: pos,
      to: { x: at.x - 6, y: at.y },
      // Wait for a thrown toy to land.
      start: now + (from ? FLIGHT_S * 0.5 : 0),
      toy,
      returnTo: rules.fetch && from ? clampToGround(from) : null,
    });
    return animal.kind;
  }

  /** Start / move the feather wand. */
  holdFeather(at: Point, cast: AnimalSpec[], now: number): AnimalKind | null {
    if (!this.feather) {
      const animal = this.responder('feather', cast);
      if (!animal) return null;
      this.feather = { at, animal: animal.kind, lastPounce: now };
      this.visits.set(animal.kind, {
        animal: animal.kind,
        home: { x: animal.x, y: animal.y },
        phase: 'go',
        from: this.positionOf(animal, now) ?? { x: animal.x, y: animal.y },
        to: clampToGround(at),
        start: now,
        toy: null,
        returnTo: null,
      });
    }
    this.feather.at = at;
    return this.feather.animal;
  }

  releaseFeather(now: number): void {
    if (!this.feather) return;
    const v = this.visits.get(this.feather.animal);
    if (v) this.goHome(v, now);
    this.feather = null;
  }

  get featherAt(): Point | null {
    return this.feather?.at ?? null;
  }

  shake(now: number): void {
    this.shakeStart = now;
  }

  private responder(kind: ToyKind, cast: AnimalSpec[]): AnimalSpec | null {
    for (const want of TOY_RULES[kind].animals) {
      const a = cast.find((c) => c.kind === want);
      if (a && !(this.visits.get(a.kind)?.toy && this.visits.get(a.kind)?.phase !== 'back'))
        return a;
    }
    return null;
  }

  private goHome(v: Visit, now: number) {
    v.from = this.walkPosition(v, now);
    v.to = v.home;
    v.phase = 'back';
    v.start = now;
    v.toy = null;
  }

  private walkPosition(v: Visit, now: number): Point {
    if (v.phase === 'act') return v.to;
    const d = dist(v.from, v.to);
    const t = d === 0 ? 1 : Math.min(1, Math.max(0, ((now - v.start) * WALK) / d));
    return lerp(v.from, v.to, t);
  }

  private arrived(v: Visit, now: number) {
    return now - v.start >= dist(v.from, v.to) / WALK;
  }

  /** Advance everyone's plans. Returns events that just happened (for sounds and hearts). */
  update(now: number): { animal: AnimalKind; event: AnimalEvent }[] {
    const happened: { animal: AnimalKind; event: AnimalEvent }[] = [];

    // The cat chases the held feather, pouncing now and then.
    if (this.feather) {
      const v = this.visits.get(this.feather.animal);
      if (v) {
        const here = this.walkPosition(v, now);
        const target = clampToGround({ x: this.feather.at.x - 5, y: this.feather.at.y + 10 });
        if (dist(target, v.to) > 3) {
          v.from = here;
          v.to = target;
          v.start = now;
          v.phase = 'go';
        }
        if (dist(here, target) < 10 && now - this.feather.lastPounce > 1.1) {
          this.feather.lastPounce = now;
          happened.push({ animal: v.animal, event: 'pounce' });
        }
      }
    }

    for (const v of this.visits.values()) {
      if (this.feather?.animal === v.animal) continue;
      if (v.phase === 'go' && now >= v.start && this.arrived(v, now)) {
        v.phase = 'act';
        v.start = now;
        happened.push({ animal: v.animal, event: v.toy ? TOY_RULES[v.toy.kind].act : 'hop' });
      } else if (v.phase === 'act' && now - v.start >= ACT_S) {
        const toy = v.toy;
        if (toy && TOY_RULES[toy.kind].eaten) {
          this.toys = this.toys.filter((t) => t !== toy);
          this.goHome(v, now);
        } else if (toy && v.returnTo) {
          toy.carriedBy = v.animal;
          v.phase = 'carry';
          v.from = v.to;
          v.to = { x: v.returnTo.x - 6, y: v.returnTo.y };
          v.start = now;
        } else {
          if (toy) toy.until = now + REST_S;
          this.goHome(v, now);
        }
      } else if (v.phase === 'carry' && this.arrived(v, now)) {
        const toy = v.toy;
        if (toy) {
          toy.carriedBy = null;
          toy.at = clampToGround({ x: v.to.x + 6, y: v.to.y });
          toy.until = now + REST_S;
        }
        happened.push({ animal: v.animal, event: 'wiggle' });
        this.goHome(v, now);
      } else if (v.phase === 'back' && this.arrived(v, now)) {
        this.visits.delete(v.animal);
      }
    }
    this.toys = this.toys.filter((t) => t.until === null || now < t.until);
    return happened;
  }

  /** Where an animal is drawn now, if it's away from home (null = at home, idle). */
  positionOf(animal: AnimalSpec, now: number): Point | null {
    const v = this.visits.get(animal.kind);
    if (!v || now < v.start) return v ? v.from : null;
    return this.walkPosition(v, now);
  }

  /** Walking (and which way it faces) for the idle pose. */
  motionOf(kind: AnimalKind, now: number): { walking: boolean; left: boolean } | null {
    const v = this.visits.get(kind);
    if (!v) return null;
    const walking = v.phase !== 'act' && now >= v.start && !this.arrived(v, now);
    return { walking, left: v.to.x < v.from.x };
  }

  /** Toys to draw, where they are now. */
  toysAt(now: number, cast: AnimalSpec[]): { kind: ToyKind; at: Point; lift: number }[] {
    return this.toys.map((toy) => {
      if (toy.carriedBy) {
        const a = cast.find((c) => c.kind === toy.carriedBy);
        const p = (a && this.positionOf(a, now)) ?? toy.at;
        return { kind: toy.kind, at: { x: p.x + 7, y: p.y - 4 }, lift: 0 };
      }
      if (toy.flight && now - toy.flight.start < FLIGHT_S) {
        const t = Math.max(0, (now - toy.flight.start) / FLIGHT_S);
        const p = lerp(toy.flight.from, toy.at, t);
        return { kind: toy.kind, at: p, lift: Math.round(Math.sin(t * Math.PI) * 30) };
      }
      return { kind: toy.kind, at: toy.at, lift: 0 };
    });
  }

  get busy(): boolean {
    return this.visits.size > 0 || this.toys.length > 0 || this.feather !== null;
  }
}
