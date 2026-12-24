import { useState, type RefObject } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import type { ToyKind } from '@/lib/pixel/props';
import type { MeadowStage } from '@/lib/scene/meadow-stage';
import { isBall, TOY_RULES, type Point } from '@/lib/scene/play';
import { toScenePoint, type Viewport } from '@/lib/scene/viewport';

import { countInteraction } from './use-animal-care';

export interface DraggedToy {
  toy: ToyKind;
  at: Point;
}

export function useMeadowToys(
  stage: MeadowStage,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  viewport: Viewport | null,
) {
  const { play } = usePreferences();
  const [dragged, setDragged] = useState<DraggedToy | null>(null);

  const toScene = (screen: Point): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas || !viewport) return null;
    const { left, top } = canvas.getBoundingClientRect();
    return toScenePoint(viewport, screen.x - left, screen.y - top);
  };

  const drag = (toy: ToyKind, at: Point) => {
    setDragged({ toy, at });
    const scenePoint = toy === 'feather' ? toScene(at) : null;
    if (scenePoint) stage.holdFeather(scenePoint);
  };

  const drop = (toy: ToyKind, at: Point, flungFrom: Point | null) => {
    setDragged(null);
    if (toy === 'feather') {
      stage.releaseFeather();
      countInteraction('feather');
      return;
    }
    const released = toScene(at);
    if (!released || !stage.dropToy(toy, released, flungFrom && toScene(flungFrom))) return;
    play(isBall(toy) ? 'boop' : 'pop');
    countInteraction(TOY_RULES[toy].interaction);
  };

  const toss = (toy: ToyKind) => {
    if (stage.tossToFriend(toy)) countInteraction(TOY_RULES[toy].interaction);
  };

  return { dragged, drag, drop, toss };
}
