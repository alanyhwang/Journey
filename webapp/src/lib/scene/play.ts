import type { InteractionKind } from '@journey/backend/shared';

import type { ToyKind } from '@/lib/pixel/props';
import { inPond, POND } from '@/lib/pixel/geometry';
import type { Season } from '@/lib/season';

import type { AnimalEvent, AnimalKind, AnimalSpec } from './animals';

export interface Point {
  x: number;
  y: number;
}

export const TOY_RULES: Record<
  ToyKind,
  {
    label: string;
    animals: AnimalKind[];
    act: AnimalEvent;
    eaten: boolean;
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

export function toysFor(cast: AnimalSpec[], season: Season): ToyKind[] {
  const here = new Set(cast.map((a) => a.kind));
  return (Object.keys(TOY_RULES) as ToyKind[]).filter((toy) => {
    if (toy === 'ball' && season === 'winter') return false;
    if (toy === 'snowball' && season !== 'winter') return false;
    return TOY_RULES[toy].animals.some((a) => here.has(a));
  });
}

export const isBall = (toy: ToyKind): boolean => toy === 'ball' || toy === 'snowball';

export function landingSpot(toy: ToyKind, released: Point, flungFrom: Point | null): Point {
  if (!isBall(toy)) return released;
  const momentum = flungFrom ? (released.x - flungFrom.x) * 0.8 : 0;
  return { x: released.x + momentum, y: released.y + 8 };
}

export const GROUND = { minX: 24, maxX: 336, minY: 172, maxY: 220 };
export function clampToGround(p: Point): Point {
  const x = Math.round(Math.min(GROUND.maxX, Math.max(GROUND.minX, p.x)));
  let y = Math.round(Math.min(GROUND.maxY, Math.max(GROUND.minY, p.y)));
  if (inPond(x, y)) y = Math.min(GROUND.maxY, POND.cy + POND.ry + 7);
  return { x, y };
}

const WALK_PX_PER_S = 48;
const ACT_S = 1.2;
const FLIGHT_S = 0.6;
const REST_S = 3;
const POUNCE_EVERY_S = 1.1;
const MOUTH_REACH = 6;

export interface Happening {
  animal: AnimalKind;
  event: AnimalEvent;
}

type Phase = 'go' | 'act' | 'carry' | 'back';

interface Visit {
  animal: AnimalKind;
  home: Point;
  phase: Phase;
  from: Point;
  to: Point;
  start: number;
  toy: Toy | null;
  returnTo: Point | null;
}

export interface Toy {
  id: number;
  kind: ToyKind;
  at: Point;
  flight: { from: Point; start: number } | null;
  until: number | null;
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
  private feather: { at: Point; animal: AnimalKind; lastPounce: number } | null = null;
  shakeStart = -Infinity;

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
    const waitForLanding = from ? FLIGHT_S * 0.5 : 0;
    this.visits.set(animal.kind, {
      animal: animal.kind,
      home: { x: animal.x, y: animal.y },
      phase: 'go',
      from: pos,
      to: { x: at.x - MOUTH_REACH, y: at.y },
      start: now + waitForLanding,
      toy,
      returnTo: rules.fetch && from ? clampToGround(from) : null,
    });
    return animal.kind;
  }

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
    const t = d === 0 ? 1 : Math.min(1, Math.max(0, ((now - v.start) * WALK_PX_PER_S) / d));
    return lerp(v.from, v.to, t);
  }

  private arrived(v: Visit, now: number) {
    return now - v.start >= dist(v.from, v.to) / WALK_PX_PER_S;
  }

  update(now: number): Happening[] {
    const chase = this.chaseFeather(now);
    const steps = [...this.visits.values()]
      .filter((v) => v.animal !== this.feather?.animal)
      .map((v) => this.advance(v, now));
    this.toys = this.toys.filter((t) => t.until === null || now < t.until);
    return [chase, ...steps].filter((h) => h !== null);
  }

  private chaseFeather(now: number): Happening | null {
    const feather = this.feather;
    const v = feather && this.visits.get(feather.animal);
    if (!v) return null;
    const here = this.walkPosition(v, now);
    const target = clampToGround({ x: feather.at.x - 5, y: feather.at.y + 10 });
    if (dist(target, v.to) > 3) {
      v.from = here;
      v.to = target;
      v.start = now;
      v.phase = 'go';
    }
    const withinPounce = dist(here, target) < 10;
    if (!withinPounce || now - feather.lastPounce <= POUNCE_EVERY_S) return null;
    feather.lastPounce = now;
    return { animal: v.animal, event: 'pounce' };
  }

  private advance(v: Visit, now: number): Happening | null {
    switch (v.phase) {
      case 'go':
        if (now < v.start || !this.arrived(v, now)) return null;
        v.phase = 'act';
        v.start = now;
        return { animal: v.animal, event: v.toy ? TOY_RULES[v.toy.kind].act : 'hop' };
      case 'act':
        if (now - v.start >= ACT_S) this.finishActing(v, now);
        return null;
      case 'carry':
        if (!this.arrived(v, now)) return null;
        this.putDownToy(v, now);
        this.goHome(v, now);
        return { animal: v.animal, event: 'wiggle' };
      case 'back':
        if (this.arrived(v, now)) this.visits.delete(v.animal);
        return null;
    }
  }

  private finishActing(v: Visit, now: number) {
    const toy = v.toy;
    if (toy && TOY_RULES[toy.kind].eaten) {
      this.toys = this.toys.filter((t) => t !== toy);
      this.goHome(v, now);
    } else if (toy && v.returnTo) {
      toy.carriedBy = v.animal;
      v.phase = 'carry';
      v.from = v.to;
      v.to = { x: v.returnTo.x - MOUTH_REACH, y: v.returnTo.y };
      v.start = now;
    } else {
      if (toy) toy.until = now + REST_S;
      this.goHome(v, now);
    }
  }

  private putDownToy(v: Visit, now: number) {
    if (!v.toy) return;
    v.toy.carriedBy = null;
    v.toy.at = clampToGround({ x: v.to.x + MOUTH_REACH, y: v.to.y });
    v.toy.until = now + REST_S;
  }

  positionOf(animal: AnimalSpec, now: number): Point | null {
    const v = this.visits.get(animal.kind);
    if (!v || now < v.start) return v ? v.from : null;
    return this.walkPosition(v, now);
  }

  motionOf(kind: AnimalKind, now: number): { walking: boolean; left: boolean } | null {
    const v = this.visits.get(kind);
    if (!v) return null;
    const walking = v.phase !== 'act' && now >= v.start && !this.arrived(v, now);
    return { walking, left: v.to.x < v.from.x };
  }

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
