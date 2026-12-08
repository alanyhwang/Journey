'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { animalsForSeasons } from '@/lib/scene/animals';
import { getNatureSounds } from '@/lib/sound/nature';
import { easeInOut, shortestArc, wrapMonth } from '@/lib/scene/palette';
import {
  dominantSeason,
  seasonBlend,
  SEASONS,
  type Season,
  type SeasonWeights,
} from '@/lib/season';

import { PixelMeadow } from './pixel-meadow';
import { useScene } from './scene-provider';

/** Season weights as CSS variables (--w-winter …) — handy for styling and tests. */
function weightVars(weights: SeasonWeights): Record<string, string> {
  return Object.fromEntries(SEASONS.map((s) => [`--w-${s}`, weights[s].toFixed(3)]));
}

/** The animals on stage belong to the dominant season (never a faded mix). */
const present = (weights: SeasonWeights): Season[] => [dominantSeason(weights)];

/**
 * The living meadow behind every page (plan §4), in pixel art. Glides between seasons
 * (shortest way round the year, ~1–2.5 s) whenever the focused month/day changes; softens
 * and slows while you write; freezes when the tab is hidden; still with reduced motion.
 */
export function MeadowScene() {
  const { focus, dim, rest, objects, jar, todayPosition, hemisphere } = useScene();
  const { reducedMotion, preferences } = usePreferences();
  const root = useRef<HTMLDivElement>(null);
  const position = useRef(todayPosition);
  const [seasons, setSeasons] = useState<Season[]>(() =>
    present(seasonBlend(todayPosition, hemisphere).weights),
  );
  const [hidden, setHidden] = useState(false);

  const target = rest || focus === null ? todayPosition : focus;

  const apply = useCallback(
    (p: number) => {
      const { weights } = seasonBlend(p, hemisphere);
      const el = root.current;
      if (el) for (const [k, v] of Object.entries(weightVars(weights))) el.style.setProperty(k, v);
      getNatureSounds().setWeights(weights); // the soundscape follows the season too
      const now = present(weights);
      setSeasons((prev) => (prev.join() === now.join() ? prev : now));
    },
    [hemisphere],
  );

  useEffect(() => {
    const from = position.current;
    const delta = shortestArc(from, target);
    if (reducedMotion || Math.abs(delta) < 0.001) {
      position.current = wrapMonth(target);
      apply(position.current);
      return;
    }
    const duration = Math.min(2500, 900 + 420 * Math.abs(delta));
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      position.current = wrapMonth(from + delta * easeInOut(t));
      apply(position.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reducedMotion, apply]);

  useEffect(() => {
    const sync = () => setHidden(document.visibilityState === 'hidden');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  const cast = preferences.hideAnimals ? [] : animalsForSeasons(seasons);

  return (
    <div
      ref={root}
      className={`meadow ${dim ? 'meadow-dim' : ''} ${rest ? 'meadow-rest' : ''} ${hidden ? 'meadow-paused' : ''}`}
      style={weightVars(seasonBlend(todayPosition, hemisphere).weights) as CSSProperties}
      data-testid="meadow"
      aria-hidden={dim ? true : undefined}
      inert={dim}
    >
      <PixelMeadow
        positionRef={position}
        hemisphere={hemisphere}
        cast={cast}
        season={seasons[0] ?? 'spring'}
        interactive={!dim}
        lively={!dim && !hidden && !reducedMotion}
        still={reducedMotion}
        slow={dim}
        paused={hidden}
        sun
        objects={objects && !dim ? objects : null}
        jar={jar}
      />
      <div className="meadow-scanlines" />
      <div className="meadow-veil" />
    </div>
  );
}
