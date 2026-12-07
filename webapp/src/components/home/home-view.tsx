'use client';

import { useEffect, useMemo, useState } from 'react';

import { useSceneObjects, useSceneRest } from '@/components/scene/scene-provider';

/**
 * Home layout with scene mode (plan §3.1): the welcome column and calendar can be put away
 * to just enjoy the meadow. In scene mode the calendar hangs on the tree and the journal
 * waits on the picnic blanket — click either to come back. `/?scene=1` opens in scene mode
 * (the journal's "Close book" button goes there).
 */
export function HomeView({
  today,
  startInScene,
  aside,
  calendar,
}: {
  today: string;
  startInScene: boolean;
  aside: React.ReactNode;
  calendar: React.ReactNode;
}) {
  const [sceneMode, setSceneMode] = useState(startInScene);
  useSceneRest(sceneMode);

  const objects = useMemo(
    () =>
      sceneMode
        ? { onOpenCalendar: () => setSceneMode(false), journalHref: `/journal/${today}` }
        : null,
    [sceneMode, today],
  );
  useSceneObjects(objects);

  // Keep ?scene in the URL so a reload stays put.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (sceneMode) url.searchParams.set('scene', '1');
    else url.searchParams.delete('scene');
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }, [sceneMode]);

  const panel = `transition-[opacity,transform] duration-500 ease-out ${
    sceneMode ? 'pointer-events-none -translate-y-4 opacity-0' : 'pointer-events-auto'
  }`;

  return (
    <main className="pointer-events-none mx-auto grid min-h-dvh max-w-[1440px] min-w-[1024px] grid-cols-[minmax(340px,400px)_1fr] gap-10 px-10 py-6">
      <div className={`flex flex-col gap-6 pt-2 ${panel}`} inert={sceneMode}>
        {aside}
      </div>
      <div className={`flex justify-center pt-1 ${panel}`} inert={sceneMode}>
        {calendar}
      </div>

      <button
        type="button"
        data-sound="tick"
        onClick={() => setSceneMode((v) => !v)}
        aria-pressed={sceneMode}
        className="pointer-events-auto fixed right-[68px] bottom-3 z-40 flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink bg-paper bg-grain px-4 font-bold shadow-panel hover:bg-page"
      >
        <LeafIcon />
        {sceneMode ? 'Show calendar & journal' : 'Enjoy the meadow'}
      </button>
    </main>
  );
}

function LeafIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 20 C4 10 10 4 20 4 C20 14 14 20 4 20 Z"
        fill="#6FAE5B"
        stroke="#4A3527"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M4 20 L14 10" stroke="#4A3527" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
