'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type RefObject } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { hash2, PixelBuffer } from '@/lib/pixel/buffer';
import { pixelSeasonAt, type PixelSeason } from '@/lib/pixel/palettes';
import {
  appear,
  BLANKET,
  BRANCH_TIP,
  createMasks,
  H,
  paintFrame,
  paintStatic,
  W,
} from '@/lib/pixel/scene';
import {
  drawBlanketAndBook,
  drawHangingCalendar,
  drawSprite,
  spriteSize,
} from '@/lib/pixel/sprites';
import { presence, type AnimalEvent, type AnimalKind, type AnimalSpec } from '@/lib/scene/animals';
import type { Hemisphere } from '@/lib/season';

import type { SceneObjects } from './scene-provider';

const FPS = 12;
const EVENT_SECONDS: Record<AnimalEvent, number> = {
  hop: 0.7,
  wiggle: 0.8,
  look: 1.4,
  run: 2.6,
  pounce: 1.1,
};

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

/**
 * The pixel-art meadow (plan §4): painted at 360×225 into a canvas and scaled up with
 * square pixels, anchored to the bottom of the window. Invisible buttons sit over each
 * animal and scene object so they can be clicked, tabbed to and read by screen readers.
 */
export function PixelMeadow({
  positionRef,
  hemisphere,
  cast,
  interactive,
  lively,
  still,
  slow,
  paused,
  sun,
  objects,
}: {
  /** Current season position (fractional month), animated by MeadowScene. */
  positionRef: RefObject<number>;
  hemisphere: Hemisphere;
  cast: AnimalSpec[];
  /** Animals and objects can be clicked (not while the journal is open). */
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
}) {
  const router = useRouter();
  const { play } = usePreferences();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<{ scale: number; ox: number; oy: number } | null>(null);
  const [hearts, setHearts] = useState<{ kind: AnimalKind; id: number }[]>([]);
  const events = useRef(new Map<AnimalKind, ActiveEvent>());
  const sceneTime = useRef(0);
  const heartIds = useRef(0);
  const live = useRef({ cast, objects, still, slow, paused, sun });

  useEffect(() => {
    live.current = { cast, objects, still, slow, paused, sun };
  }, [cast, objects, still, slow, paused, sun]);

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

  // Render loop.
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const image = ctx.createImageData(W, H);
    const base = new PixelBuffer(W, H);
    const out = new PixelBuffer(W, H);
    const masks = createMasks();
    let season: PixelSeason | null = null;
    let painted = NaN;
    let last = performance.now();

    const draw = () => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const {
        cast: animals,
        objects: objs,
        still: calm,
        slow: slowed,
        paused: off,
        sun: showSun,
      } = live.current;
      if (off) return;
      if (!calm) sceneTime.current += dt * (slowed ? 0.4 : 1);
      const t = sceneTime.current;

      const pos = positionRef.current ?? 0;
      if (!season || Math.abs(pos - painted) > 0.0005) {
        season = pixelSeasonAt(pos, hemisphere);
        paintStatic(base, season.palette, season.weights, masks);
        painted = pos;
      }
      paintFrame(out, base, season.palette, season.weights, masks, {
        t,
        particles: !calm,
        sun: showSun,
      });

      if (objs) {
        drawHangingCalendar(
          out,
          BRANCH_TIP.x,
          BRANCH_TIP.y,
          calm ? 0 : Math.round(Math.sin(t * 1.4)),
        );
        drawBlanketAndBook(out, BLANKET.x, BLANKET.y);
      }
      animals.forEach((animal, i) => {
        const ev = events.current.get(animal.kind);
        if (ev && t - ev.start > EVENT_SECONDS[ev.event]) events.current.delete(animal.kind);
        const { dx, dy, flip, blink } = pose(animal, i, calm ? 0 : t, ev);
        drawSprite(out, animal.sprite, animal.colors, animal.x + dx, animal.y + dy, {
          flip,
          blink: !calm && blink,
          presence: appear(presence(animal, season!.weights)),
        });
      });

      image.data.set(out.data);
      ctx.putImageData(image, 0, 0);
    };

    draw();
    const timer = window.setInterval(draw, 1000 / FPS);
    return () => window.clearInterval(timer);
  }, [positionRef, hemisphere]);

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
          if (pick && event) events.current.set(pick.kind, { event, start: sceneTime.current });
          schedule();
        },
        4500 + Math.random() * 6500,
      );
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [lively]);

  const pet = (animal: AnimalSpec) => {
    events.current.set(animal.kind, { event: animal.reaction, start: sceneTime.current });
    play(animal.sound);
    const id = ++heartIds.current;
    setHearts((h) => [...h, { kind: animal.kind, id }]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1200);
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
              aria-label="Open today’s journal page"
              className="pixel-hotspot"
              style={box(BLANKET.x - 18, BLANKET.y - 10, 40, 18)}
              onClick={() => {
                play('page');
                router.push(objects.journalHref);
              }}
            />
          </>
        ) : null}
      </div>
    </>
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
