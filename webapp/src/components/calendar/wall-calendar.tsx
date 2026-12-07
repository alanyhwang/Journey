'use client';

import { addMonthsToMonth, monthOf, type IsoMonth, type MonthView } from '@journey/backend/shared';
import { useCallback, useEffect, useRef, useState } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';
import { useSceneFocus } from '@/components/scene/scene-provider';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { positionOfMonth } from '@/lib/scene/position';

import { CalendarSheet, MoodLegend } from './calendar-sheet';

/** A sheet mid-flip, drawn on top of the base sheet. */
type Flip = { view: MonthView; kind: 'lift-away' | 'swing-down'; key: number };

const WHEEL_COOLDOWN_MS = 450;

/**
 * The big wall calendar (plan §3.2). Flip months with the wooden arrows, ←/→ (or PageUp/
 * PageDown) while it has focus, or the mouse wheel. Months load from /api/calendar and are
 * cached; neighbours are prefetched so flips feel instant. The URL keeps ?month= in sync so
 * coming back from the journal lands on the same month.
 *
 * Flip mechanics — forward: the new month is the base and the old sheet lifts away over the
 * top. Back: the old month stays as the base while the earlier sheet swings down over it,
 * then becomes the base.
 */
export function WallCalendar({ initial }: { initial: MonthView }) {
  const today = initial.today;
  const thisMonth = monthOf(today);
  const cache = useRef(new Map<IsoMonth, MonthView>([[initial.month, initial]]));
  const [month, setMonth] = useState<IsoMonth>(initial.month);
  const [base, setBase] = useState<MonthView>(initial);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [loading, setLoading] = useState(false);
  const target = useRef<IsoMonth>(initial.month);
  const settleTo = useRef<MonthView | null>(null);
  const lastWheel = useRef(0);
  const { play } = usePreferences();
  // The meadow follows the month on the wall (plan §4.2).
  useSceneFocus(positionOfMonth(month));

  const load = useCallback(async (m: IsoMonth): Promise<MonthView> => {
    const cached = cache.current.get(m);
    if (cached) return cached;
    const res = await fetch(`/api/calendar/${m}`);
    if (!res.ok) throw new Error(`Couldn’t load ${m}`);
    const view = (await res.json()) as MonthView;
    cache.current.set(m, view);
    return view;
  }, []);

  useEffect(() => {
    for (const delta of [-1, 1]) void load(addMonthsToMonth(month, delta)).catch(() => {});
  }, [month, load]);

  const goTo = useCallback(
    async (to: IsoMonth) => {
      const from = target.current;
      if (to === from) return;
      target.current = to;
      setLoading(true);
      try {
        const next = await load(to);
        if (target.current !== to) return; // superseded by a newer flip
        const previous = cache.current.get(from) ?? next;
        const key = Date.now();
        settleTo.current = next;
        if (to > from) {
          setBase(next);
          setFlip({ view: previous, kind: 'lift-away', key });
        } else {
          setBase(previous);
          setFlip({ view: next, kind: 'swing-down', key });
        }
        setMonth(to);
        play('calendar');
        window.history.replaceState(null, '', `/?month=${to}`);
      } catch {
        target.current = from;
      } finally {
        setLoading(false);
      }
    },
    [load, play],
  );

  const settle = () => {
    if (settleTo.current) setBase(settleTo.current);
    settleTo.current = null;
    setFlip(null);
  };

  const step = (delta: number) => void goTo(addMonthsToMonth(target.current, delta));

  return (
    <section
      aria-label="Calendar"
      className="flex w-full max-w-[900px] flex-col items-center"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          step(1);
        }
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 20) return;
        const now = Date.now();
        if (now - lastWheel.current < WHEEL_COOLDOWN_MS) return;
        lastWheel.current = now;
        step(e.deltaY > 0 ? 1 : -1);
      }}
    >
      <Hanger />

      <header className="mt-4 flex w-[92%] items-center justify-between px-2 pb-3">
        <WoodenButton shape="round" size="sm" aria-label="Previous month" onClick={() => step(-1)}>
          <ChevronLeftIcon />
        </WoodenButton>
        <div className="flex flex-col items-center">
          <h2 aria-live="polite" className="font-display text-6xl leading-tight font-bold text-ink">
            {formatMonthTitle(month)}
          </h2>
          {month !== thisMonth ? (
            <button
              data-sound="tick"
              type="button"
              onClick={() => void goTo(thisMonth)}
              className="-mt-1 cursor-pointer rounded-full bg-leaf-shadow px-3 py-0.5 text-sm font-bold text-[#2e5e2a] hover:bg-[#c5e2ad]"
            >
              Back to this month
            </button>
          ) : (
            <span className="-mt-1 text-sm font-bold tracking-[0.12em] text-ink-soft uppercase">
              This month
            </span>
          )}
        </div>
        <WoodenButton shape="round" size="sm" aria-label="Next month" onClick={() => step(1)}>
          <ChevronRightIcon />
        </WoodenButton>
      </header>

      <div className={`relative h-[560px] w-full ${loading ? 'cursor-progress' : ''}`}>
        <div className="absolute inset-0" inert={flip !== null && flip.kind === 'swing-down'}>
          <CalendarSheet view={base} today={today} />
        </div>
        {flip ? (
          <div
            key={flip.key}
            aria-hidden="true"
            inert
            className={`pointer-events-none absolute inset-0 [backface-visibility:hidden] ${
              flip.kind === 'lift-away' ? 'calendar-lift-away' : 'calendar-swing-down'
            }`}
            onAnimationEnd={settle}
          >
            <CalendarSheet view={flip.view} today={today} />
          </div>
        ) : null}
      </div>

      <div className="mt-3">
        <MoodLegend />
      </div>
    </section>
  );
}

/** Wooden dowel the calendar hangs from, with its string and nail. */
function Hanger() {
  return (
    <div aria-hidden="true" className="relative flex w-full flex-col items-center">
      <svg width="220" height="44" viewBox="0 0 220 44" className="-mb-1">
        <path
          d="M30 42 L110 8 L190 42"
          fill="none"
          stroke="#8E5427"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="110" cy="8" r="5" fill="#9C9C9C" stroke="#4A3527" strokeWidth="1.8" />
      </svg>
      <div className="h-5 w-[96%] rounded-full border-[3px] border-walnut-dark bg-wood shadow-[0_4px_0_#5a361d]" />
    </div>
  );
}
