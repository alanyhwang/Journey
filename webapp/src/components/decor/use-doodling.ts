import type { DoodleStroke, PageSide } from '@journey/backend/shared';
import { useRef, type PointerEvent } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { drawDoodles, erase, extend, toPct, type PageBox } from '@/lib/decor/doodle';

import { useDecor } from './decor-provider';
import { fitCanvas } from './use-doodle-canvas';

const SCRATCH_SOUND_EVERY_MS = 140;

interface Sketch {
  before: DoodleStroke[];
  strokes: DoodleStroke[];
  box: PageBox;
  origin: { left: number; top: number };
  ratio: number;
  lastScratchAt: number;
}

type SurfacePointerEvent = PointerEvent<HTMLElement>;

const layerOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-decor-layer]');

const pointOn = ({ origin, box }: Pick<Sketch, 'origin' | 'box'>, e: SurfacePointerEvent) =>
  toPct(e.clientX - origin.left, e.clientY - origin.top, box);

function extendLastStroke(
  strokes: DoodleStroke[],
  x: number,
  y: number,
  box: PageBox,
): DoodleStroke[] {
  const last = strokes.at(-1);
  if (!last) return strokes;
  const points = extend(last.points, x, y, box);
  return points === last.points ? strokes : [...strokes.slice(0, -1), { ...last, points }];
}

export function useDoodling(side: PageSide) {
  const { tool, pencil, strokesOf, commitStrokes, setTargetSide } = useDecor();
  const { play } = usePreferences();
  const previewRef = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const sketch = useRef<Sketch | null>(null);
  const erasing = tool === 'eraser';

  const scratch = (s: Sketch, now: number) => {
    if (now - s.lastScratchAt < SCRATCH_SOUND_EVERY_MS) return;
    s.lastScratchAt = now;
    play(erasing ? 'eraser' : 'pencil');
  };

  const paintNextFrame = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const s = sketch.current;
      const ctx = previewRef.current?.getContext('2d');
      if (s && ctx) drawDoodles(ctx, s.strokes, s.box, s.ratio);
    });
  };

  const onPointerDown = (e: SurfacePointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setTargetSide(side);
    const origin = e.currentTarget.getBoundingClientRect();
    const box = { width: origin.width, height: origin.height };
    const [x, y] = pointOn({ origin, box }, e);
    const before = strokesOf(side);
    const strokes = erasing ? erase(before, x, y, box) : [...before, { ...pencil, points: [x, y] }];
    const ratio = previewRef.current ? fitCanvas(previewRef.current, box) : 1;
    sketch.current = { before, strokes, box, origin, ratio, lastScratchAt: 0 };
    const layer = layerOf(e.currentTarget);
    if (layer) layer.dataset.sketching = '';
    paintNextFrame();
    scratch(sketch.current, e.timeStamp);
  };

  const onPointerMove = (e: SurfacePointerEvent) => {
    const s = sketch.current;
    if (!s) return;
    const [x, y] = pointOn(s, e);
    const next = erasing ? erase(s.strokes, x, y, s.box) : extendLastStroke(s.strokes, x, y, s.box);
    if (next === s.strokes) return;
    s.strokes = next;
    paintNextFrame();
    scratch(s, e.timeStamp);
  };

  const onPointerUp = (e: SurfacePointerEvent) => {
    const s = sketch.current;
    sketch.current = null;
    cancelAnimationFrame(frame.current);
    if (s && s.strokes !== s.before) commitStrokes(side, s.before, s.strokes);
    const layer = layerOf(e.currentTarget);
    const preview = previewRef.current;
    requestAnimationFrame(function revealSavedDoodle() {
      if (layer) delete layer.dataset.sketching;
      preview?.getContext('2d')?.clearRect(0, 0, preview.width, preview.height);
    });
  };

  return {
    previewRef,
    erasing,
    surfaceProps: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
