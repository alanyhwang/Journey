'use client';

import type { DecorationView, DoodleStroke, PageSide } from '@journey/backend/shared';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { drawDoodles, erase, extend, toPct, type PageBox } from '@/lib/decor/doodle';

import { StickerImage, stickerWidthCqw, WASHI_THICKNESS_CQW, WashiStrip } from './decor-art';
import { useOptionalDecor } from './decor-provider';

/**
 * The decoration layer over one journal page (plan §3.5–3.6). Stickers, tape and doodles
 * sit on the paper in one stack, positioned in page percentages. Outside decorate mode the
 * layer is see-through to the pointer, so the page underneath works as usual.
 */

type Placed = Exclude<DecorationView, { kind: 'doodle' }>;
type DragMode = 'move' | 'rotate' | 'scale' | 'stretch';

const clampPct = (v: number) => Math.min(100, Math.max(0, Math.round(v * 100) / 100));
const snap = (deg: number, step = 5) => {
  const d = Math.round(deg / step) * step;
  return ((((d + 180) % 360) + 360) % 360) - 180;
};
const clampScale = (s: number) => Math.min(3, Math.max(0.4, Math.round(s * 100) / 100));
const clampLength = (l: number) => Math.min(140, Math.max(8, Math.round(l * 10) / 10));

/** A page's decorations, read-only (the turning page, or a page that isn't open). */
export function DecorLayer({
  side,
  items,
  live = false,
}: {
  side: PageSide;
  items: DecorationView[];
  /** The open page: interactive while decorating. */
  live?: boolean;
}) {
  const decor = useOptionalDecor();
  const active = live && !!decor?.decorating;
  const drawing = active && (decor.tool === 'pencil' || decor.tool === 'eraser');
  const mine = items.filter((d) => d.side === side);

  return (
    <div
      data-decor-layer={side}
      data-active={active ? '' : undefined}
      aria-label={active ? `Decorations on the ${side} page` : undefined}
      role={active ? 'group' : undefined}
      onPointerDown={
        active && !drawing
          ? (e) => {
              if (e.target === e.currentTarget) {
                decor.select(null);
                decor.setTargetSide(side);
              }
            }
          : undefined
      }
      className="[container-type:size] pointer-events-none absolute inset-0 overflow-hidden data-active:pointer-events-auto data-active:outline-2 data-active:-outline-offset-4 data-active:outline-[#c9b48f] data-active:outline-dashed data-dragging:z-30 data-dragging:overflow-visible"
    >
      {mine.map((item, i) =>
        item.kind === 'doodle' ? (
          <DoodleCanvas key={item.id} strokes={item.strokes} z={i + 1} />
        ) : (
          <PlacedItem
            key={item.id}
            item={item}
            z={i + 1}
            interactive={active && !drawing}
            side={side}
          />
        ),
      )}
      {drawing ? <DrawSurface side={side} /> : null}
    </div>
  );
}

// ── stickers and tape ────────────────────────────────────────────────────────

/** Where and how big an item is drawn (also written straight to the DOM while dragging). */
function placedStyle(item: Placed, z: number): React.CSSProperties {
  return {
    left: `${item.x}%`,
    top: `${item.y}%`,
    zIndex: z,
    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
    width: `${item.kind === 'sticker' ? stickerWidthCqw(item.slug, item.scale) : item.length}cqw`,
    height: item.kind === 'washi' ? `${WASHI_THICKNESS_CQW}cqw` : undefined,
  };
}

function itemLabel(item: Placed): string {
  return item.kind === 'sticker'
    ? `${STICKER_ART[item.slug].label} sticker`
    : `${WASHI_ART[item.slug].label} washi tape`;
}

function PlacedItem({
  item,
  z,
  interactive,
  side,
}: {
  item: Placed;
  z: number;
  interactive: boolean;
  side: PageSide;
}) {
  const decor = useOptionalDecor();
  const selected = interactive && decor?.selectedId === item.id;
  const node = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const drag = useRef<{
    mode: DragMode;
    pointerX: number;
    pointerY: number;
    centerX: number;
    centerY: number;
    layer: DOMRect;
    /** The item as it was when the drag started; every move is measured from here. */
    orig: Placed;
    patch: Record<string, number>;
    moved: boolean;
  } | null>(null);

  const start = (e: PointerEvent<HTMLElement>, mode: DragMode) => {
    if (!decor || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    decor.select(item.id);
    decor.setTargetSide(side);
    const layerEl = e.currentTarget.closest('[data-decor-layer]') as HTMLElement;
    const layer = layerEl.getBoundingClientRect();
    drag.current = {
      mode,
      pointerX: e.clientX,
      pointerY: e.clientY,
      centerX: layer.left + (item.x / 100) * layer.width,
      centerY: layer.top + (item.y / 100) * layer.height,
      layer,
      orig: item,
      patch: {},
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === 'move') layerEl.dataset.dragging = '';
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || !decor) return;
    const dx = e.clientX - d.pointerX;
    const dy = e.clientY - d.pointerY;
    if (!d.moved && Math.hypot(dx, dy) < 2) return;
    d.moved = true;
    const fromCenter = Math.hypot(e.clientX - d.centerX, e.clientY - d.centerY);
    const { orig } = d;
    let patch: Record<string, number>;
    if (d.mode === 'move') {
      // Free while dragging (it may cross to the other page); clamped when dropped.
      patch = {
        x: Math.round((orig.x + (dx / d.layer.width) * 100) * 100) / 100,
        y: Math.round((orig.y + (dy / d.layer.height) * 100) * 100) / 100,
      };
    } else if (d.mode === 'rotate') {
      const angle = (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI;
      patch = { rotation: snap(angle + 90) };
    } else if (d.mode === 'scale' && orig.kind === 'sticker') {
      const startDist = Math.max(8, Math.hypot(d.pointerX - d.centerX, d.pointerY - d.centerY));
      patch = { scale: clampScale((orig.scale * fromCenter) / startDist) };
    } else {
      patch = { length: clampLength(((fromCenter * 2) / d.layer.width) * 100) };
    }
    d.patch = patch;
    // Move the element directly, once per frame. Updating React state on every pointer
    // move re-rendered the whole open book and made dragging lag; state is set on release.
    const preview = { ...orig, ...patch } as Placed;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (node.current) Object.assign(node.current.style, placedStyle(preview, z));
    });
  };

  const end = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    const layerEl = e.currentTarget.closest('[data-decor-layer]') as HTMLElement | null;
    if (layerEl) delete layerEl.dataset.dragging;
    if (!d || !decor || !d.moved) return;

    let patch: Record<string, number | string> = { ...d.patch };
    if (d.mode === 'move') {
      // Dropped on the other page? Move it there.
      const spread = layerEl?.closest('[data-decor-spread]');
      const other = spread?.querySelector<HTMLElement>(
        `[data-decor-layer="${side === 'left' ? 'right' : 'left'}"]`,
      );
      const r = other?.getBoundingClientRect();
      if (
        r &&
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      ) {
        patch = {
          side: side === 'left' ? 'right' : 'left',
          x: clampPct(((e.clientX - r.left) / r.width) * 100),
          y: clampPct(((e.clientY - r.top) / r.height) * 100),
        };
        decor.setTargetSide(patch.side as PageSide);
      } else {
        patch = { x: clampPct(Number(patch.x ?? item.x)), y: clampPct(Number(patch.y ?? item.y)) };
      }
    }
    // Show exactly what is saved (a skipped last frame may have left an in-between look).
    if (node.current && !patch.side) {
      Object.assign(node.current.style, placedStyle({ ...d.orig, ...patch } as Placed, z));
    }
    decor.change(item.id, patch, true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!decor || e.target !== e.currentTarget) return;
    const step = e.shiftKey ? 5 : 1;
    const nudge: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const n = nudge[e.key];
    if (n) {
      decor.change(item.id, { x: clampPct(item.x + n[0]), y: clampPct(item.y + n[1]) });
    } else if (e.key === '[' || e.key === ']') {
      decor.change(item.id, { rotation: snap(item.rotation + (e.key === '[' ? -15 : 15), 15) });
    } else if (e.key === '-' || e.key === '=' || e.key === '+') {
      const bigger = e.key !== '-';
      decor.change(
        item.id,
        item.kind === 'sticker'
          ? { scale: clampScale(item.scale + (bigger ? 0.1 : -0.1)) }
          : { length: clampLength(item.length + (bigger ? 5 : -5)) },
      );
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      decor.remove(item.id);
    } else if (e.key === 'PageUp') {
      decor.toFront(item.id);
    } else if (e.key === 'PageDown') {
      decor.toBack(item.id);
    } else if (e.key === 'Escape') {
      decor.select(null);
    } else {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={node}
      data-decoration={item.kind}
      data-slug={item.slug}
      data-selected={selected ? '' : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? itemLabel(item) : undefined}
      aria-pressed={interactive ? selected : undefined}
      aria-keyshortcuts={
        interactive
          ? 'ArrowUp ArrowDown ArrowLeft ArrowRight [ ] - + Delete PageUp PageDown'
          : undefined
      }
      onPointerDown={interactive ? (e) => start(e, 'move') : undefined}
      onPointerMove={interactive ? move : undefined}
      onPointerUp={interactive ? end : undefined}
      onPointerCancel={interactive ? end : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      onFocus={interactive ? () => decor?.select(item.id) : undefined}
      className={`absolute touch-none ${
        interactive ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : ''
      } outline-none data-selected:outline-2 data-selected:outline-offset-4 data-selected:outline-ink data-selected:outline-dashed ${
        decor?.freshId === item.id ? 'decor-stick' : ''
      }`}
      style={placedStyle(item, z)}
    >
      {item.kind === 'sticker' ? (
        <StickerImage slug={item.slug} />
      ) : (
        <WashiStrip slug={item.slug} className="size-full" />
      )}
      {selected ? (
        <>
          <Handle
            label="Turn"
            className="-top-7 left-1/2 -translate-x-1/2 cursor-alias rounded-full"
            onPointerDown={(e) => start(e, 'rotate')}
            onPointerMove={move}
            onPointerUp={end}
          />
          <Handle
            label={item.kind === 'sticker' ? 'Resize' : 'Stretch'}
            className={
              item.kind === 'sticker'
                ? '-right-3 -bottom-3 cursor-nwse-resize'
                : 'top-1/2 -right-3 -translate-y-1/2 cursor-ew-resize'
            }
            onPointerDown={(e) => start(e, item.kind === 'sticker' ? 'scale' : 'stretch')}
            onPointerMove={move}
            onPointerUp={end}
          />
        </>
      ) : null}
    </div>
  );
}

function Handle({
  label,
  className,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  label: string;
  className: string;
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLElement>) => void;
}) {
  return (
    <span
      data-handle={label.toLowerCase()}
      title={label}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`absolute size-4 touch-none border-2 border-ink bg-sunshine shadow-[2px_2px_0_rgb(58_42_30/0.3)] ${className}`}
    />
  );
}

// ── doodles ──────────────────────────────────────────────────────────────────

/** Keeps a box's CSS size, for the doodle canvas and the pencil. */
function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState<PageBox | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setBox((b) => (b && b.width === width && b.height === height ? b : { width, height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, box] as const;
}

function DoodleCanvas({ strokes, z }: { strokes: DoodleStroke[]; z: number }) {
  const [ref, box] = useBoxSize<HTMLCanvasElement>();
  // Before paint, so when the pencil's preview goes away the new drawing is already there.
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas || !box) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    const ctx = canvas.getContext('2d');
    if (ctx) drawDoodles(ctx, strokes, box, ratio);
  }, [ref, box, strokes]);
  return (
    <canvas
      ref={ref}
      data-decoration="doodle"
      aria-hidden="true"
      className="absolute inset-0 size-full"
      style={{ zIndex: z }}
    />
  );
}

const SCRATCH_MS = 140;

/**
 * Takes pencil and eraser input over the page. While a stroke is in progress it's drawn on
 * this surface's own canvas (the page's doodle canvas is hidden meanwhile); the strokes go
 * into React state only when the pencil lifts. Updating state on every pointer move
 * re-rendered the whole open book and made drawing lag.
 */
function DrawSurface({ side }: { side: PageSide }) {
  const decor = useOptionalDecor();
  const { play } = usePreferences();
  const preview = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const work = useRef<{
    before: DoodleStroke[];
    strokes: DoodleStroke[];
    box: PageBox;
    rect: DOMRect;
    ratio: number;
    sound: number;
  } | null>(null);

  if (!decor) return null;
  const erasing = decor.tool === 'eraser';

  const at = (e: PointerEvent<HTMLElement>, rect: DOMRect, box: PageBox) =>
    toPct(e.clientX - rect.left, e.clientY - rect.top, box);

  const scratch = (now: number) => {
    const w = work.current;
    if (!w || now - w.sound < SCRATCH_MS) return;
    w.sound = now;
    play(erasing ? 'eraser' : 'pencil');
  };

  /** Draws the stroke in progress on the preview canvas, once per frame. */
  const paint = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const w = work.current;
      const ctx = preview.current?.getContext('2d');
      if (w && ctx) drawDoodles(ctx, w.strokes, w.box, w.ratio);
    });
  };

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    decor.setTargetSide(side);
    const rect = e.currentTarget.getBoundingClientRect();
    const box = { width: rect.width, height: rect.height };
    const before = decor.strokesOf(side);
    const [x, y] = at(e, rect, box);
    const strokes = erasing
      ? erase(before, x, y, box)
      : [...before, { color: decor.pencil.color, size: decor.pencil.size, points: [x, y] }];
    const ratio = window.devicePixelRatio || 1;
    work.current = { before, strokes, box, rect, ratio, sound: 0 };
    const canvas = preview.current;
    if (canvas) {
      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);
    }
    // Hide the page's own doodles while the preview shows them (and the new stroke).
    const layerEl = e.currentTarget.closest<HTMLElement>('[data-decor-layer]');
    if (layerEl) layerEl.dataset.sketching = '';
    paint();
    scratch(e.timeStamp);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const w = work.current;
    if (!w) return;
    const [x, y] = at(e, w.rect, w.box);
    if (erasing) {
      const next = erase(w.strokes, x, y, w.box);
      if (next === w.strokes) return;
      w.strokes = next;
    } else {
      const last = w.strokes.at(-1);
      if (!last) return;
      const points = extend(last.points, x, y, w.box);
      if (points === last.points) return;
      w.strokes = [...w.strokes.slice(0, -1), { ...last, points }];
    }
    paint();
    scratch(e.timeStamp);
  };

  const up = (e: PointerEvent<HTMLElement>) => {
    const w = work.current;
    work.current = null;
    cancelAnimationFrame(frame.current);
    if (w && w.strokes !== w.before) decor.drawStrokes(side, w.strokes, { before: w.before });
    // The page's doodle canvas now has the new strokes: show it again, clear the preview.
    const layerEl = e.currentTarget.closest<HTMLElement>('[data-decor-layer]');
    const canvas = preview.current;
    requestAnimationFrame(() => {
      if (layerEl) delete layerEl.dataset.sketching;
      canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    });
  };

  return (
    <div
      data-draw-surface={side}
      aria-hidden="true"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      className={`absolute inset-0 z-[9999] touch-none ${erasing ? 'cursor-cell' : 'cursor-crosshair'}`}
    >
      <canvas ref={preview} data-doodle-preview className="pointer-events-none size-full" />
    </div>
  );
}
