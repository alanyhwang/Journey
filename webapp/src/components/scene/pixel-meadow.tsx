'use client';

import { useMemo, useState, type RefObject } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { PixelArt } from '@/components/ui/pixel-art';
import {
  BASKET_SPOT,
  BLANKET,
  BRANCH_TIP,
  H,
  JAR_SPOT,
  SHAKEABLE_TRUNK,
  W,
} from '@/lib/pixel/geometry';
import { BASKET, JAR, propSize, TOYS } from '@/lib/pixel/props';
import { spriteSize } from '@/lib/pixel/sprites';
import type { AnimalSpec } from '@/lib/scene/animals';
import type { StageView } from '@/lib/scene/meadow-stage';
import { toysFor } from '@/lib/scene/play';
import { toScreenBox, type SceneRegion } from '@/lib/scene/viewport';
import type { Hemisphere, Season } from '@/lib/season';

import { AnimalHotspot } from './animal-hotspot';
import type { SceneObjects } from './scene-provider';
import { ToyBasket } from './toy-basket';
import { countInteraction, useAnimalCare } from './use-animal-care';
import { useMeadowStage } from './use-meadow-stage';
import { useMeadowToys } from './use-meadow-toys';
import { useSceneViewport } from './use-scene-viewport';

const CALENDAR_REGION: SceneRegion = { x: BRANCH_TIP.x - 9, y: BRANCH_TIP.y, w: 18, h: 23 };
const JOURNAL_REGION: SceneRegion = { x: BLANKET.x - 18, y: BLANKET.y - 10, w: 40, h: 18 };
const JAR_REGION = regionAbove(JAR_SPOT, propSize(JAR));
const BASKET_REGION = regionAbove(BASKET_SPOT, propSize(BASKET));

function regionAbove(spot: { x: number; y: number }, size: { w: number; h: number }): SceneRegion {
  return { x: spot.x - size.w / 2 - 1, y: spot.y - size.h - 1, w: size.w + 2, h: size.h + 2 };
}

function animalRegion({ sprite, x, y }: AnimalSpec): SceneRegion {
  const { w, h } = spriteSize(sprite);
  return { x: x - w / 2 - 3, y: y - h - 4, w: w + 6, h: h + 6 };
}

export function PixelMeadow({
  positionRef,
  hemisphere,
  cast,
  season,
  interactive,
  still,
  paused,
  objects,
  jar,
}: {
  positionRef: RefObject<number>;
  hemisphere: Hemisphere;
  cast: AnimalSpec[];
  season: Season;
  interactive: boolean;
  still: boolean;
  paused: boolean;
  objects: SceneObjects | null;
  jar: (() => void) | null;
}) {
  const { play } = usePreferences();
  const [basketOpen, setBasketOpen] = useState(false);
  const sceneObjectsOut = objects !== null;
  const toyBasketOut = sceneObjectsOut && interactive && !still;

  const view = useMemo<StageView>(
    () => ({
      cast,
      season,
      sceneObjectsOut,
      toyBasketOut,
      still,
      slow: !interactive,
      paused,
      playSound: play,
    }),
    [cast, season, sceneObjectsOut, toyBasketOut, still, interactive, paused, play],
  );
  const { canvasRef, stage } = useMeadowStage({
    view,
    hemisphere,
    positionRef,
    idleAntics: interactive && !paused && !still,
  });
  const viewport = useSceneViewport(canvasRef);
  const { hearts, pet, stroke } = useAnimalCare(stage);
  const { dragged, drag, drop, toss } = useMeadowToys(stage, canvasRef, viewport);

  const over = (region: SceneRegion) =>
    viewport ? toScreenBox(viewport, region) : { display: 'none' as const };
  const toys = toyBasketOut ? toysFor(cast, season) : [];

  return (
    <>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="meadow-art pixel-canvas"
        aria-hidden="true"
      />
      <div className="pixel-hotspots">
        {cast.map((animal) => (
          <AnimalHotspot
            key={animal.kind}
            animal={animal}
            hearts={hearts}
            interactive={interactive}
            style={over(animalRegion(animal))}
            onPet={() => pet(animal)}
            onStroke={(x) => stroke(animal, x)}
          />
        ))}
        {jar && interactive ? (
          <button
            type="button"
            data-sound="tick"
            aria-label="Open the sunshine jar"
            title="The sunshine jar"
            className="pixel-hotspot"
            onClick={jar}
            style={over(JAR_REGION)}
          />
        ) : null}
        {interactive && !still ? (
          <button
            type="button"
            aria-label="Shake the tree"
            className="pixel-hotspot"
            onClick={() => {
              stage.shakeTree();
              play('page');
              countInteraction('shake_tree');
            }}
            style={over(SHAKEABLE_TRUNK)}
          />
        ) : null}
        {objects && interactive ? (
          <>
            <button
              type="button"
              aria-label="Open the calendar"
              className="pixel-hotspot"
              style={over(CALENDAR_REGION)}
              onClick={() => {
                play('calendar');
                objects.onOpenCalendar();
              }}
            />
            <button
              type="button"
              aria-label="Open the journal"
              className="pixel-hotspot"
              style={over(JOURNAL_REGION)}
              onClick={() => {
                play('page');
                objects.onOpenJournal();
              }}
            />
          </>
        ) : null}
        {toys.length > 0 ? (
          <button
            type="button"
            data-sound="wood"
            aria-label="Toy basket"
            aria-expanded={basketOpen}
            className="pixel-hotspot"
            onClick={() => setBasketOpen((open) => !open)}
            style={over(BASKET_REGION)}
          />
        ) : null}
      </div>
      {toyBasketOut && basketOpen && viewport ? (
        <ToyBasket
          toys={toys}
          style={{
            left: viewport.left + (BASKET_SPOT.x - 18) * viewport.scale,
            bottom: (H - BASKET_SPOT.y + propSize(BASKET).h + 3) * viewport.scale,
          }}
          onClose={() => setBasketOpen(false)}
          onDrag={drag}
          onDrop={drop}
          onToss={toss}
        />
      ) : null}
      {dragged && viewport ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: dragged.at.x, top: dragged.at.y }}
        >
          <PixelArt
            grid={TOYS[dragged.toy].grid}
            colors={TOYS[dragged.toy].colors}
            scale={Math.round(viewport.scale)}
          />
        </div>
      ) : null}
    </>
  );
}
