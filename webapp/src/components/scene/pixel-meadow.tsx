'use client';

import type { InteractionKind } from '@journey/backend/shared';
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';

import { countInteractionAction } from '@/app/actions/delight';
import { usePreferences } from '@/components/providers/preferences-provider';
import { PixelArt } from '@/components/ui/pixel-art';
import { hash2, PixelBuffer, type Rgb } from '@/lib/pixel/buffer';
import { pixelSeasonAt, type PixelSeason } from '@/lib/pixel/palettes';
import {
  BASKET,
  BASKET_COLORS,
  BASKET_SPOT,
  drawProp,
  JAR,
  JAR_COLORS,
  JAR_SPOT,
  propSize,
  TOYS,
  type ToyKind,
} from '@/lib/pixel/props';
import { BLANKET, BRANCH_TIP, createMasks, H, paintFrame, paintStatic, W } from '@/lib/pixel/scene';
import {
  drawBlanketAndBook,
  drawHangingCalendar,
  drawSprite,
  spriteSize,
} from '@/lib/pixel/sprites';
import { type AnimalEvent, type AnimalKind, type AnimalSpec } from '@/lib/scene/animals';
import { MeadowPlay, TOY_RULES, toysFor, type Point } from '@/lib/scene/play';
import type { Hemisphere, Season } from '@/lib/season';

import type { SceneObjects } from './scene-provider';

const FPS = 12;
const EVENT_SECONDS: Record<AnimalEvent, number> = {
  hop: 0.7,
  wiggle: 0.8,
  look: 1.4,
  run: 2.6,
  pounce: 1.1,
};
const CATS: AnimalKind[] = ['siamese', 'cat', 'cat-nap'];
/** Strokes before a petted cat curls up into a loaf, and how long it naps. */
const STROKES_TO_LOAF = 5;
const LOAF_S = 8;
const SHAKE_S = 2.6;
/** The right-hand framing tree's trunk, for "shake the tree". */
const TREE = { x: W - 12, y: 96, w: 12, h: H - 96 };

type ActiveEvent = { event: AnimalEvent; start: number };

/** Where an animal is drawn this frame: idle bob + whatever it's doing. */
function pose(animal: AnimalSpec, index: number, t: number, ev: ActiveEvent | undefined) {
  let dx = 0;
  let dy = Math.floor(t * 1.4 + index * 0.37) % 5 === 0 ? -1 : 0; // a slow breathing bob
  let flip = Boolean(animal.flip);
  if (ev) {
    const p = Math.min(1, (t - ev.start) / EVENT_SECONDS[ev.event]);
    const arc = Math.sin(p * Math.PI);
    switch (ev.event) {
      case 'hop':
        dy = -Math.round(arc * 7);
        break;
      case 'wiggle':
        dx = Math.floor(p * 10) % 2 ? 1 : -1;
        break;
      case 'look':
        if (p > 0.2 && p < 0.8) flip = !flip;
        break;
      case 'pounce':
        dy = -Math.round(arc * 10);
        dx = Math.round(arc * 8);
        break;
      case 'run': {
        const far = 40;
        if (p < 0.45) {
          dx = -Math.round((p / 0.45) * far);
          flip = true;
        } else if (p < 0.55) {
          dx = -far;
        } else {
          dx = -far + Math.round(((p - 0.55) / 0.45) * far);
        }
        dy = Math.floor(t * 10) % 2 ? -1 : 0;
        break;
      }
    }
  }
  const blink = hash2(Math.floor(t * 4), index, 77) > 0.94;
  return { dx, dy, flip, blink };
}

/** Leaves, petals or snow shaken out of the big tree (plan §4.3 "shake the tree"). */
const SHAKE_COLORS: Record<Season, Rgb[]> = {
  winter: [
    [255, 255, 255],
    [214, 228, 240],
  ],
  spring: [
    [249, 198, 211],
    [244, 163, 187],
    [255, 255, 255],
  ],
  summer: [
    [111, 174, 91],
    [140, 193, 82],
  ],
  autumn: [
    [255, 154, 60],
    [255, 201, 60],
    [232, 112, 40],
  ],
};

const now = () => performance.now() / 1000;

/**
 * The pixel-art meadow (plan §4): painted at 360×225 into a canvas and scaled up with
 * square pixels, anchored to the bottom of the window. Invisible buttons sit over each
 * animal and scene object so they can be clicked, tabbed to and read by screen readers.
 *
 * Phase 7 adds the sunshine jar on the log, stroking the cats, shaking the big tree and — in
 * scene mode — the toy basket: drag a toy onto the meadow (or fling the ball) and the right
 * animal comes to play (lib/scene/play.ts).
 */
export function PixelMeadow({
  positionRef,
  hemisphere,
  cast,
  season,
  interactive,
  lively,
  still,
  slow,
  paused,
  sun,
  objects,
  jar,
}: {
  /** Current season position (fractional month), animated by MeadowScene. */
  positionRef: RefObject<number>;
  hemisphere: Hemisphere;
  cast: AnimalSpec[];
  /** The season in charge (picks the toys). */
  season: Season;
  /** Animals and objects can be clicked (not while writing). */
  interactive: boolean;
  /** Animals do random things on their own. */
  lively: boolean;
  /** Reduced motion: nothing moves (season changes still repaint). */
  still: boolean;
  /** Journal open: everything moves at less than half speed. */
  slow: boolean;
  /** Tab hidden: stop rendering. */
  paused: boolean;
  /** Draw the sun (scene mode / behind the journal). */
  sun: boolean;
  objects: SceneObjects | null;
  /** Opens the sunshine jar, when the desk offers one. */
  jar: (() => void) | null;
}) {
  const { play } = usePreferences();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<{ scale: number; ox: number; oy: number } | null>(null);
  const [hearts, setHearts] = useState<{ kind: AnimalKind; id: number }[]>([]);
  const [basketOpen, setBasketOpen] = useState(false);
  const [ghost, setGhost] = useState<{ kind: ToyKind; x: number; y: number } | null>(null);
  const events = useRef(new Map<AnimalKind, ActiveEvent>());
  const sceneTime = useRef(0);
  const heartIds = useRef(0);
  const [meadowPlay] = useState(() => new MeadowPlay());
  const loafUntil = useRef(new Map<AnimalKind, number>());
  const strokes = useRef(
    new Map<AnimalKind, { lastX: number; dir: number; flips: number; count: number }>(),
  );
  // Toys only in scene mode (the journal put away), and not with reduced motion.
  const toysOn = Boolean(objects) && interactive && !still;
  const live = useRef({ cast, objects, still, slow, paused, sun, season, toysOn, play });

  useEffect(() => {
    live.current = { cast, objects, still, slow, paused, sun, season, toysOn, play };
  }, [cast, objects, still, slow, paused, sun, season, toysOn, play]);

  // Map scene pixels to screen pixels (object-fit: cover, anchored bottom-centre).
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const scale = Math.max(r.width / W, r.height / H);
      setLayout({ scale, ox: (r.width - W * scale) / 2, oy: r.height - H * scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const heart = (kind: AnimalKind) => {
    const id = ++heartIds.current;
    setHearts((h) => [...h, { kind, id }]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1200);
  };

  // Render loop.
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const image = ctx.createImageData(W, H);
    const base = new PixelBuffer(W, H);
    const out = new PixelBuffer(W, H);
    const masks = createMasks();
    let pixelSeason: PixelSeason | null = null;
    let painted = NaN;
    let last = performance.now();

    const draw = () => {
      const nowMs = performance.now();
      const dt = Math.min(0.25, (nowMs - last) / 1000);
      last = nowMs;
      const {
        cast: animals,
        objects: objs,
        still: calm,
        slow: slowed,
        paused: off,
        sun: showSun,
        season: inCharge,
        toysOn: basket,
        play: sound,
      } = live.current;
      if (off) return;
      if (!calm) sceneTime.current += dt * (slowed ? 0.4 : 1);
      const t = sceneTime.current;
      const real = now();

      const pos = positionRef.current ?? 0;
      if (!pixelSeason || Math.abs(pos - painted) > 0.0005) {
        pixelSeason = pixelSeasonAt(pos, hemisphere);
        paintStatic(base, pixelSeason.palette, pixelSeason.weights, masks);
        painted = pos;
      }
      paintFrame(out, base, pixelSeason.palette, pixelSeason.weights, masks, {
        t,
        particles: !calm,
        sun: showSun,
      });

      // Things that happened in play: the animal reacts, with its sound and a heart.
      for (const happened of meadowPlay.update(real)) {
        events.current.set(happened.animal, { event: happened.event, start: t });
        const animal = animals.find((a) => a.kind === happened.animal);
        if (animal) sound(animal.sound);
      }

      if (objs) {
        drawHangingCalendar(
          out,
          BRANCH_TIP.x,
          BRANCH_TIP.y,
          calm ? 0 : Math.round(Math.sin(t * 1.4)),
        );
        drawBlanketAndBook(out, BLANKET.x, BLANKET.y);
      }
      if (basket) drawProp(out, BASKET, BASKET_COLORS, BASKET_SPOT.x, BASKET_SPOT.y);

      // The sunshine jar on the log; its fireflies blink.
      drawProp(out, JAR, JAR_COLORS, JAR_SPOT.x, JAR_SPOT.y, (ch, i, j) =>
        ch === 'y' && !calm && hash2(i, j, Math.floor(t * 3)) > 0.55 ? '#FFF4C2' : null,
      );

      animals.forEach((animal, i) => {
        const ev = events.current.get(animal.kind);
        if (ev && t - ev.start > EVENT_SECONDS[ev.event]) events.current.delete(animal.kind);
        const { dx, dy, flip, blink } = pose(animal, i, calm ? 0 : t, ev);
        const away = meadowPlay.positionOf(animal, real);
        const motion = meadowPlay.motionOf(animal.kind, real);
        const x = away ? Math.round(away.x) : animal.x;
        const y = away ? Math.round(away.y) : animal.y;
        const walkBob = motion?.walking && Math.floor(real * 8) % 2 ? -1 : 0;
        const loaf = (loafUntil.current.get(animal.kind) ?? 0) > real;
        drawSprite(out, loaf ? 'catNap' : animal.sprite, animal.colors, x + dx, y + dy + walkBob, {
          flip: motion ? motion.left : flip,
          blink: !calm && (blink || loaf),
          presence: 1, // animals are always drawn in full (MeadowScene picks the cast)
        });
      });

      for (const toy of meadowPlay.toysAt(real, animals)) {
        const { grid, colors } = TOYS[toy.kind];
        drawProp(out, grid, colors, Math.round(toy.at.x), Math.round(toy.at.y - toy.lift));
      }

      // A shaken tree: a shower of the season's leaves, petals or snow, and a peeking squirrel.
      const shaken = real - meadowPlay.shakeStart;
      if (shaken >= 0 && shaken < SHAKE_S) {
        const colors = SHAKE_COLORS[inCharge];
        for (let i = 0; i < 46; i++) {
          const x0 = W - 70 + hash2(i, 1, 9) * 70;
          const y0 = hash2(i, 2, 9) * 60;
          const fallSpeed = 28 + hash2(i, 3, 9) * 30;
          const x = Math.round(x0 + Math.sin(shaken * 3 + i) * 4 - shaken * 6);
          const y = Math.round(y0 + shaken * fallSpeed);
          if (y < H) out.set(x, y, colors[i % colors.length]!);
        }
        if (shaken > 0.3 && shaken < 2.1) {
          drawSprite(
            out,
            'squirrel',
            { a: '#C7743A', b: '#F6DDBF', c: '#3A2A1E' },
            W - 14 - Math.round(Math.min(1, (shaken - 0.3) * 4) * 4),
            122,
            { flip: true },
          );
        }
      }

      image.data.set(out.data);
      ctx.putImageData(image, 0, 0);
    };

    draw();
    const timer = window.setInterval(draw, 1000 / FPS);
    return () => window.clearInterval(timer);
  }, [positionRef, hemisphere, meadowPlay]);

  // Now and then, someone does something.
  useEffect(() => {
    if (!lively) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          const animals = live.current.cast;
          const pick = animals[Math.floor(Math.random() * animals.length)];
          const event = pick?.events[Math.floor(Math.random() * pick.events.length)];
          if (pick && event && !meadowPlay.motionOf(pick.kind, now())) {
            events.current.set(pick.kind, { event, start: sceneTime.current });
          }
          schedule();
        },
        4500 + Math.random() * 6500,
      );
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [lively, meadowPlay]);

  const count = (kind: InteractionKind) => void countInteractionAction(kind);

  const pet = (animal: AnimalSpec) => {
    events.current.set(animal.kind, { event: animal.reaction, start: sceneTime.current });
    play(animal.sound);
    heart(animal.kind);
    if (CATS.includes(animal.kind)) count('pet_cat');
  };

  /** Stroking a cat back and forth: every few changes of direction is one stroke. */
  const stroke = (animal: AnimalSpec, e: PointerEvent<HTMLElement>) => {
    if (!CATS.includes(animal.kind) || e.pointerType === 'touch') return;
    const s = strokes.current.get(animal.kind) ?? { lastX: e.clientX, dir: 0, flips: 0, count: 0 };
    const dx = e.clientX - s.lastX;
    if (Math.abs(dx) < 4) return;
    const dir = Math.sign(dx);
    if (s.dir !== 0 && dir !== s.dir) s.flips++;
    s.dir = dir;
    s.lastX = e.clientX;
    if (s.flips >= 4) {
      s.flips = 0;
      s.count++;
      play('purr');
      heart(animal.kind);
      count('pet_cat');
      events.current.set(animal.kind, { event: 'wiggle', start: sceneTime.current });
      if (s.count >= STROKES_TO_LOAF && animal.kind !== 'cat-nap') {
        s.count = 0;
        loafUntil.current.set(animal.kind, now() + LOAF_S); // purred itself to sleep
      }
    }
    strokes.current.set(animal.kind, s);
  };

  /** Screen → scene pixel coordinates. */
  const toScene = (clientX: number, clientY: number): Point | null => {
    const el = canvas.current;
    if (!el || !layout) return null;
    const r = el.getBoundingClientRect();
    return {
      x: (clientX - r.left - layout.ox) / layout.scale,
      y: (clientY - r.top - layout.oy) / layout.scale,
    };
  };

  /** Screen-space box for a region of the pixel scene. */
  const box = (x: number, y: number, w: number, h: number) =>
    layout
      ? {
          left: layout.ox + x * layout.scale,
          top: layout.oy + y * layout.scale,
          width: w * layout.scale,
          height: h * layout.scale,
        }
      : { display: 'none' as const };

  const toyList = toysOn ? toysFor(cast, season) : [];
  const jarSize = propSize(JAR);
  const basketSize = propSize(BASKET);

  return (
    <>
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="meadow-art pixel-canvas"
        aria-hidden="true"
      />
      <div className="pixel-hotspots">
        {cast.map((animal) => {
          const { w, h } = spriteSize(animal.sprite);
          return (
            <button
              key={animal.kind}
              type="button"
              data-animal={animal.kind}
              aria-label={`Pet the ${animal.label.toLowerCase()}`}
              tabIndex={interactive ? 0 : -1}
              disabled={!interactive}
              onClick={() => pet(animal)}
              onPointerMove={(e) => stroke(animal, e)}
              className="pixel-hotspot"
              style={box(animal.x - w / 2 - 3, animal.y - h - 4, w + 6, h + 6)}
            >
              {hearts
                .filter((x) => x.kind === animal.kind)
                .map((x) => (
                  <PixelHeart key={x.id} />
                ))}
            </button>
          );
        })}
        {jar && interactive ? (
          <button
            type="button"
            data-sound="tick"
            aria-label="Open the sunshine jar"
            title="The sunshine jar"
            className="pixel-hotspot"
            onClick={jar}
            style={box(
              JAR_SPOT.x - jarSize.w / 2 - 1,
              JAR_SPOT.y - jarSize.h - 1,
              jarSize.w + 2,
              jarSize.h + 2,
            )}
          />
        ) : null}
        {interactive && !still ? (
          <button
            type="button"
            aria-label="Shake the tree"
            className="pixel-hotspot"
            onClick={() => {
              meadowPlay.shake(now());
              play('page');
              count('shake_tree');
            }}
            style={box(TREE.x, TREE.y, TREE.w, TREE.h - 30)}
          />
        ) : null}
        {objects && interactive ? (
          <>
            <button
              type="button"
              aria-label="Open the calendar"
              className="pixel-hotspot"
              style={box(BRANCH_TIP.x - 9, BRANCH_TIP.y, 18, 23)}
              onClick={() => {
                play('calendar');
                objects.onOpenCalendar();
              }}
            />
            <button
              type="button"
              aria-label="Open the journal"
              className="pixel-hotspot"
              style={box(BLANKET.x - 18, BLANKET.y - 10, 40, 18)}
              onClick={() => {
                play('page');
                objects.onOpenJournal();
              }}
            />
          </>
        ) : null}
        {toysOn && toyList.length > 0 ? (
          <button
            type="button"
            data-sound="wood"
            aria-label="Toy basket"
            aria-expanded={basketOpen}
            className="pixel-hotspot"
            onClick={() => setBasketOpen((o) => !o)}
            style={box(
              BASKET_SPOT.x - basketSize.w / 2 - 1,
              BASKET_SPOT.y - basketSize.h - 1,
              basketSize.w + 2,
              basketSize.h + 2,
            )}
          />
        ) : null}
      </div>
      {toysOn && basketOpen && layout ? (
        <ToyBasket
          toys={toyList}
          style={{
            left: layout.ox + (BASKET_SPOT.x - 18) * layout.scale,
            bottom: (H - BASKET_SPOT.y + basketSize.h + 3) * layout.scale,
          }}
          onClose={() => setBasketOpen(false)}
          onDrag={(kind, x, y) => {
            setGhost({ kind, x, y });
            if (kind === 'feather') {
              const at = toScene(x, y);
              if (at) meadowPlay.holdFeather(at, cast, now());
            }
          }}
          onDrop={(kind, x, y, from) => {
            setGhost(null);
            if (kind === 'feather') {
              meadowPlay.releaseFeather(now());
              count('feather');
              return;
            }
            const at = toScene(x, y);
            if (!at) return;
            // A flung ball keeps going a little in the direction it was thrown.
            const thrown = from ? toScene(from.x, from.y) : null;
            const target =
              kind === 'ball' || kind === 'snowball'
                ? { x: at.x + (thrown ? (at.x - thrown.x) * 0.8 : 0), y: at.y + 8 }
                : at;
            if (meadowPlay.place(kind, target, cast, now(), kind.endsWith('ball') ? at : null)) {
              play(kind.endsWith('ball') ? 'boop' : 'pop');
              count(TOY_RULES[kind].interaction);
            }
          }}
          onPick={(kind) => {
            // Keyboard / click: toss it somewhere near the friend it's for.
            const friend = cast.find((a) => TOY_RULES[kind].animals.includes(a.kind));
            if (!friend) return;
            const spot = { x: friend.x + (friend.x > 180 ? -50 : 50), y: friend.y };
            if (kind === 'feather') {
              meadowPlay.holdFeather({ x: friend.x + 12, y: friend.y - 14 }, cast, now());
              window.setTimeout(() => meadowPlay.releaseFeather(now()), 2500);
              count('feather');
              return;
            }
            const thrown = kind.endsWith('ball') ? { x: friend.x, y: friend.y } : null;
            if (meadowPlay.place(kind, spot, cast, now(), thrown)) {
              count(TOY_RULES[kind].interaction);
            }
          }}
        />
      ) : null}
      {ghost && layout ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: ghost.x, top: ghost.y }}
        >
          <PixelArt
            grid={TOYS[ghost.kind].grid}
            colors={TOYS[ghost.kind].colors}
            scale={Math.round(layout.scale)}
          />
        </div>
      ) : null}
    </>
  );
}

/** The basket's toys: drag one onto the meadow (fling the ball), or click to toss it. */
function ToyBasket({
  toys,
  style,
  onClose,
  onDrag,
  onDrop,
  onPick,
}: {
  toys: ToyKind[];
  style: React.CSSProperties;
  onClose: () => void;
  onDrag: (kind: ToyKind, x: number, y: number) => void;
  onDrop: (kind: ToyKind, x: number, y: number, from: { x: number; y: number } | null) => void;
  onPick: (kind: ToyKind) => void;
}) {
  const press = useRef<{
    kind: ToyKind;
    dragging: boolean;
    trail: { x: number; y: number; t: number }[];
  } | null>(null);
  const skipClick = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-label="Toy basket"
      className="px-frame pointer-events-auto fixed z-40 m-1 flex flex-col gap-2 bg-paper p-3"
      style={style}
    >
      <p className="font-display text-sm font-bold text-ink">Drag a toy into the meadow</p>
      <ul className="flex gap-2">
        {toys.map((kind) => (
          <li key={kind}>
            <button
              type="button"
              data-toy={kind}
              aria-label={`${TOY_RULES[kind].label}: drag it into the meadow, or press to toss it`}
              title={TOY_RULES[kind].label}
              className="px-frame px-frame-sm px-btn m-1 flex size-14 cursor-grab touch-none flex-col items-center justify-center gap-0.5 active:cursor-grabbing"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                press.current = {
                  kind,
                  dragging: false,
                  trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const p = press.current;
                if (!p) return;
                const first = p.trail[0]!;
                if (!p.dragging && Math.hypot(e.clientX - first.x, e.clientY - first.y) > 6) {
                  p.dragging = true;
                }
                p.trail = [...p.trail.slice(-4), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
                if (p.dragging) onDrag(kind, e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                const p = press.current;
                press.current = null;
                if (!p?.dragging) return;
                skipClick.current = true;
                // Where the last few moves came from: a quick flick throws further.
                const recent = p.trail.find((s) => e.timeStamp - s.t < 120) ?? null;
                onDrop(kind, e.clientX, e.clientY, recent);
              }}
              onPointerCancel={() => {
                press.current = null;
              }}
              onClick={() => {
                if (skipClick.current) {
                  skipClick.current = false;
                  return;
                }
                onPick(kind);
              }}
            >
              <PixelArt grid={TOYS[kind].grid} colors={TOYS[kind].colors} scale={5} />
            </button>
          </li>
        ))}
      </ul>
      <p className="font-hand text-lg leading-tight text-ink-soft">
        Stroke a cat back and forth, or shake the big tree.
      </p>
    </div>
  );
}

/** A little pixel heart that floats up when an animal is petted. */
function PixelHeart() {
  return (
    <svg
      className="heart pixel-heart"
      viewBox="0 0 7 6"
      width="21"
      height="18"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" fill="#3A2A1E" />
      <path d="M1 1h2v1h1V1h2v2H5v1H4v1H3V4H2V3H1z" fill="#E58C8A" />
    </svg>
  );
}
