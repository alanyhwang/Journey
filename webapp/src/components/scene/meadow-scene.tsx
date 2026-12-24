'use client';

import type { CSSProperties } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { animalsForSeasons } from '@/lib/scene/animals';
import { seasonBlend } from '@/lib/season';

import { PixelMeadow } from './pixel-meadow';
import { useScene } from './scene-provider';
import { seasonWeightVars, useSeasonGlide } from './use-season-glide';
import { useTabHidden } from './use-tab-hidden';

export function MeadowScene() {
  const { focus, dim, rest, objects, jar, todayPosition, hemisphere } = useScene();
  const { reducedMotion, preferences } = usePreferences();
  const hidden = useTabHidden();
  const { rootRef, positionRef, season } = useSeasonGlide({
    start: todayPosition,
    target: rest ? todayPosition : (focus ?? todayPosition),
    hemisphere,
    instant: reducedMotion,
  });
  const cast = preferences.hideAnimals ? [] : animalsForSeasons([season]);

  return (
    <div
      ref={rootRef}
      className={`meadow ${dim ? 'meadow-dim' : ''} ${rest ? 'meadow-rest' : ''} ${hidden ? 'meadow-paused' : ''}`}
      style={seasonWeightVars(seasonBlend(todayPosition, hemisphere).weights) as CSSProperties}
      data-testid="meadow"
      aria-hidden={dim ? true : undefined}
      inert={dim}
    >
      <PixelMeadow
        positionRef={positionRef}
        hemisphere={hemisphere}
        cast={cast}
        season={season}
        interactive={!dim}
        still={reducedMotion}
        paused={hidden}
        objects={dim ? null : objects}
        jar={jar}
      />
      <div className="meadow-scanlines" />
      <div className="meadow-veil" />
    </div>
  );
}
