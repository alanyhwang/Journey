import { paintFrame } from '@/lib/pixel/atmosphere';
import { hash2, PixelBuffer } from '@/lib/pixel/buffer';
import {
  BASKET_SPOT,
  BLANKET,
  BRANCH_TIP,
  createMasks,
  H,
  JAR_SPOT,
  W,
} from '@/lib/pixel/geometry';
import { paintStatic } from '@/lib/pixel/landscape';
import { pixelSeasonAt, type PixelSeason } from '@/lib/pixel/palettes';
import {
  BASKET,
  BASKET_COLORS,
  drawProp,
  JAR,
  JAR_COLORS,
  TOYS,
  type ToyKind,
} from '@/lib/pixel/props';
import { drawBlanketAndBook, drawHangingCalendar, drawSprite } from '@/lib/pixel/sprites';
import type { Hemisphere, Season } from '@/lib/season';
import type { SoundName } from '@/lib/sound/engine';

import type { AnimalKind, AnimalSpec } from './animals';
import { CatStrokes } from './cat-strokes';
import { isBall, landingSpot, MeadowPlay, TOY_RULES, type Point } from './play';
import { hasEnded, poseOf, type ActiveEvent } from './pose';
import { drawTreeShake } from './tree-shake';

const FPS = 12;
const LONGEST_FRAME_S = 0.25;
const SLOW_MOTION = 0.4;
const REPAINT_AFTER_MONTHS = 0.0005;
const LOAF_S = 8;
const FEATHER_TEASE_MS = 2500;
const IDLE_ANTICS_MS = { atLeast: 4500, spread: 6500 };
const FIREFLY_BRIGHT = '#FFF4C2';

export interface StageView {
  cast: AnimalSpec[];
  season: Season;
  sceneObjectsOut: boolean;
  toyBasketOut: boolean;
  still: boolean;
  slow: boolean;
  paused: boolean;
  playSound: (name: SoundName) => void;
}

const nowS = () => performance.now() / 1000;

export class MeadowStage {
  private readonly play = new MeadowPlay();
  private readonly strokes = new CatStrokes();
  private readonly activeEvents = new Map<AnimalKind, ActiveEvent>();
  private readonly loafUntil = new Map<AnimalKind, number>();
  private sceneTime = 0;

  constructor(private view: StageView) {}

  setView(view: StageView): void {
    this.view = view;
  }

  startRendering(
    ctx: CanvasRenderingContext2D,
    hemisphere: Hemisphere,
    readSeasonPosition: () => number,
  ): () => void {
    const image = ctx.createImageData(W, H);
    const base = new PixelBuffer(W, H);
    const out = new PixelBuffer(W, H);
    const masks = createMasks();
    let painted: { season: PixelSeason; position: number } | null = null;
    let lastFrameMs = performance.now();

    const repaintSeason = (position: number): PixelSeason => {
      const season = pixelSeasonAt(position, hemisphere);
      paintStatic(base, season.palette, season.weights, masks);
      painted = { season, position };
      return season;
    };

    const renderFrame = () => {
      const frameMs = performance.now();
      const now = frameMs / 1000;
      const elapsed = Math.min(LONGEST_FRAME_S, (frameMs - lastFrameMs) / 1000);
      lastFrameMs = frameMs;
      const { still, slow, paused } = this.view;
      if (paused) return;
      if (!still) this.sceneTime += elapsed * (slow ? SLOW_MOTION : 1);

      const position = readSeasonPosition();
      const upToDate = painted && Math.abs(position - painted.position) <= REPAINT_AFTER_MONTHS;
      const { palette, weights } = painted && upToDate ? painted.season : repaintSeason(position);
      paintFrame(out, base, palette, weights, masks, {
        t: this.sceneTime,
        particles: !still,
        sun: true,
      });
      this.reactToPlay(now);
      this.drawObjects(out);
      this.drawAnimals(out, now);
      this.drawToys(out, now);
      drawTreeShake(out, this.view.season, now - this.play.shakeStart);

      image.data.set(out.data);
      ctx.putImageData(image, 0, 0);
    };

    renderFrame();
    const timer = window.setInterval(renderFrame, 1000 / FPS);
    return () => window.clearInterval(timer);
  }

  startIdleAntics(): () => void {
    let timer = 0;
    const scheduleNext = () => {
      timer = window.setTimeout(
        () => {
          this.doSomethingIdle();
          scheduleNext();
        },
        IDLE_ANTICS_MS.atLeast + Math.random() * IDLE_ANTICS_MS.spread,
      );
    };
    scheduleNext();
    return () => window.clearTimeout(timer);
  }

  pet(animal: AnimalSpec): void {
    this.activeEvents.set(animal.kind, { event: animal.reaction, start: this.sceneTime });
  }

  strokeCat(cat: AnimalKind, x: number): boolean {
    const result = this.strokes.move(cat, x);
    if (result === 'nothing') return false;
    this.activeEvents.set(cat, { event: 'wiggle', start: this.sceneTime });
    if (result === 'fall-asleep') this.loafUntil.set(cat, nowS() + LOAF_S);
    return true;
  }

  shakeTree(): void {
    this.play.shake(nowS());
  }

  holdFeather(at: Point): void {
    this.play.holdFeather(at, this.view.cast, nowS());
  }

  releaseFeather(): void {
    this.play.releaseFeather(nowS());
  }

  dropToy(toy: ToyKind, released: Point, flungFrom: Point | null): boolean {
    const target = landingSpot(toy, released, flungFrom);
    const flightStart = isBall(toy) ? released : null;
    return this.play.place(toy, target, this.view.cast, nowS(), flightStart) !== null;
  }

  tossToFriend(toy: ToyKind): boolean {
    const friend = this.view.cast.find((a) => TOY_RULES[toy].animals.includes(a.kind));
    if (!friend) return false;
    if (toy === 'feather') {
      this.holdFeather({ x: friend.x + 12, y: friend.y - 14 });
      window.setTimeout(() => this.releaseFeather(), FEATHER_TEASE_MS);
      return true;
    }
    const towardsMiddle = friend.x > W / 2 ? -50 : 50;
    const target = { x: friend.x + towardsMiddle, y: friend.y };
    const flightStart = isBall(toy) ? { x: friend.x, y: friend.y } : null;
    return this.play.place(toy, target, this.view.cast, nowS(), flightStart) !== null;
  }

  private doSomethingIdle(): void {
    const { cast } = this.view;
    const animal = cast[Math.floor(Math.random() * cast.length)];
    const event = animal?.events[Math.floor(Math.random() * animal.events.length)];
    if (!animal || !event || this.play.motionOf(animal.kind, nowS())) return;
    this.activeEvents.set(animal.kind, { event, start: this.sceneTime });
  }

  private reactToPlay(now: number): void {
    for (const { animal: kind, event } of this.play.update(now)) {
      this.activeEvents.set(kind, { event, start: this.sceneTime });
      const animal = this.view.cast.find((a) => a.kind === kind);
      if (animal) this.view.playSound(animal.sound);
    }
  }

  private drawObjects(out: PixelBuffer): void {
    const { sceneObjectsOut, toyBasketOut, still } = this.view;
    const t = this.sceneTime;
    if (sceneObjectsOut) {
      const sway = still ? 0 : Math.round(Math.sin(t * 1.4));
      drawHangingCalendar(out, BRANCH_TIP.x, BRANCH_TIP.y, sway);
      drawBlanketAndBook(out, BLANKET.x, BLANKET.y);
    }
    if (toyBasketOut) drawProp(out, BASKET, BASKET_COLORS, BASKET_SPOT.x, BASKET_SPOT.y);

    const blinkFireflies = (ch: string, i: number, j: number) =>
      ch === 'y' && !still && hash2(i, j, Math.floor(t * 3)) > 0.55 ? FIREFLY_BRIGHT : null;
    drawProp(out, JAR, JAR_COLORS, JAR_SPOT.x, JAR_SPOT.y, blinkFireflies);
  }

  private drawAnimals(out: PixelBuffer, now: number): void {
    const { cast, still } = this.view;
    cast.forEach((animal, index) => {
      const pose = poseOf(
        animal,
        index,
        still ? 0 : this.sceneTime,
        this.currentEvent(animal.kind),
      );
      const motion = this.play.motionOf(animal.kind, now);
      const { x, y } = this.play.positionOf(animal, now) ?? animal;
      const walkBob = motion?.walking && Math.floor(now * 8) % 2 ? -1 : 0;
      const asleep = (this.loafUntil.get(animal.kind) ?? 0) > now;
      drawSprite(
        out,
        asleep ? 'catNap' : animal.sprite,
        animal.colors,
        Math.round(x) + pose.dx,
        Math.round(y) + pose.dy + walkBob,
        { flip: motion ? motion.left : pose.flip, blink: !still && (pose.blink || asleep) },
      );
    });
  }

  private currentEvent(kind: AnimalKind): ActiveEvent | undefined {
    const active = this.activeEvents.get(kind);
    if (active && hasEnded(active, this.sceneTime)) this.activeEvents.delete(kind);
    return active;
  }

  private drawToys(out: PixelBuffer, now: number): void {
    for (const { kind, at, lift } of this.play.toysAt(now, this.view.cast)) {
      const { grid, colors } = TOYS[kind];
      drawProp(out, grid, colors, Math.round(at.x), Math.round(at.y - lift));
    }
  }
}
