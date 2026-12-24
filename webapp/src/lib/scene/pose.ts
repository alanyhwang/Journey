import { hash2 } from '@/lib/pixel/buffer';

import type { AnimalEvent, AnimalSpec } from './animals';

export interface ActiveEvent {
  event: AnimalEvent;
  start: number;
}

export interface Pose {
  dx: number;
  dy: number;
  flip: boolean;
  blink: boolean;
}

const EVENT_SECONDS: Record<AnimalEvent, number> = {
  hop: 0.7,
  wiggle: 0.8,
  look: 1.4,
  run: 2.6,
  pounce: 1.1,
};
const RUN_DISTANCE = 40;
const RUN_OUT_UNTIL = 0.45;
const RUN_BACK_FROM = 0.55;

export const hasEnded = ({ event, start }: ActiveEvent, t: number): boolean =>
  t - start > EVENT_SECONDS[event];

const breathingBob = (t: number, index: number) =>
  Math.floor(t * 1.4 + index * 0.37) % 5 === 0 ? -1 : 0;

function runOffset(progress: number): number {
  if (progress < RUN_OUT_UNTIL) return -Math.round((progress / RUN_OUT_UNTIL) * RUN_DISTANCE);
  if (progress < RUN_BACK_FROM) return -RUN_DISTANCE;
  return -RUN_DISTANCE + Math.round(((progress - RUN_BACK_FROM) / RUN_OUT_UNTIL) * RUN_DISTANCE);
}

export function poseOf(
  animal: AnimalSpec,
  index: number,
  t: number,
  active: ActiveEvent | undefined,
): Pose {
  const pose: Pose = {
    dx: 0,
    dy: breathingBob(t, index),
    flip: Boolean(animal.flip),
    blink: hash2(Math.floor(t * 4), index, 77) > 0.94,
  };
  if (!active) return pose;

  const progress = Math.min(1, (t - active.start) / EVENT_SECONDS[active.event]);
  const arc = Math.sin(progress * Math.PI);
  switch (active.event) {
    case 'hop':
      return { ...pose, dy: -Math.round(arc * 7) };
    case 'wiggle':
      return { ...pose, dx: Math.floor(progress * 10) % 2 ? 1 : -1 };
    case 'look':
      return progress > 0.2 && progress < 0.8 ? { ...pose, flip: !pose.flip } : pose;
    case 'pounce':
      return { ...pose, dx: Math.round(arc * 8), dy: -Math.round(arc * 10) };
    case 'run':
      return {
        ...pose,
        dx: runOffset(progress),
        dy: Math.floor(t * 10) % 2 ? -1 : 0,
        flip: progress < RUN_OUT_UNTIL ? true : pose.flip,
      };
  }
}
