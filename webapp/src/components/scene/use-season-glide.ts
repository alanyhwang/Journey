import { useCallback, useEffect, useRef, useState } from 'react';

import { easeInOut, shortestArc, wrapMonth } from '@/lib/scene/palette';
import {
  dominantSeason,
  seasonBlend,
  SEASONS,
  type Hemisphere,
  type Season,
  type SeasonWeights,
} from '@/lib/season';
import { getNatureSounds } from '@/lib/sound/nature';

const ARRIVED_WITHIN_MONTHS = 0.001;

const glideDurationMs = (months: number) => Math.min(2500, 900 + 420 * Math.abs(months));

export function seasonWeightVars(weights: SeasonWeights): Record<string, string> {
  return Object.fromEntries(SEASONS.map((s) => [`--w-${s}`, weights[s].toFixed(3)]));
}

export function useSeasonGlide({
  start,
  target,
  hemisphere,
  instant,
}: {
  start: number;
  target: number;
  hemisphere: Hemisphere;
  instant: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(start);
  const [season, setSeason] = useState<Season>(() =>
    dominantSeason(seasonBlend(start, hemisphere).weights),
  );

  const moveTo = useCallback(
    (position: number) => {
      positionRef.current = wrapMonth(position);
      const { weights } = seasonBlend(positionRef.current, hemisphere);
      for (const [name, value] of Object.entries(seasonWeightVars(weights))) {
        rootRef.current?.style.setProperty(name, value);
      }
      getNatureSounds().setWeights(weights);
      setSeason(dominantSeason(weights));
    },
    [hemisphere],
  );

  useEffect(() => {
    const from = positionRef.current;
    const distance = shortestArc(from, target);
    if (instant || Math.abs(distance) < ARRIVED_WITHIN_MONTHS) {
      moveTo(target);
      return;
    }
    const duration = glideDurationMs(distance);
    const startedAt = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      moveTo(from + distance * easeInOut(progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, instant, moveTo]);

  return { rootRef, positionRef, season };
}
