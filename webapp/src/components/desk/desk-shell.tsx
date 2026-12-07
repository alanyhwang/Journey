'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

import { useSceneDim, useSceneObjects, useSceneRest } from '@/components/scene/scene-provider';
import { LeafIcon } from '@/components/ui/icons';

/** Text fields count as "writing" — the meadow quiets down while they have focus. */
function isWriting(el: EventTarget | null): boolean {
  return (
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search'))
  );
}

/**
 * The desk layout (plan §2): the tall sidebar on the left and the journal on the right,
 * floating over the meadow with room around them to see it. "Enjoy the meadow" puts both
 * away (scene mode, `?scene=1`): the calendar then hangs on the tree and the journal
 * waits on the picnic blanket — click either to come back.
 */
export function DeskShell({
  today,
  sidebar,
  children,
}: {
  today: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // ?scene=1 opens straight into scene mode.
  const startInScene = useSearchParams().get('scene') === '1';
  const [sceneMode, setSceneMode] = useState(startInScene);
  const [writing, setWriting] = useState(false);
  useSceneRest(sceneMode);
  useSceneDim(writing && !sceneMode);

  // Switch scene mode, keeping ?scene in the URL so a reload stays put.
  const setScene = useCallback((on: boolean) => {
    setSceneMode(on);
    const url = new URL(window.location.href);
    if (on) url.searchParams.set('scene', '1');
    else url.searchParams.delete('scene');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }, []);

  const objects = useMemo(
    () =>
      sceneMode
        ? {
            onOpenCalendar: () => setScene(false),
            // The new URL has no ?scene, so just navigate.
            onOpenJournal: () => {
              setSceneMode(false);
              router.push(`/journal/${today}`);
            },
          }
        : null,
    [sceneMode, today, router, setScene],
  );
  useSceneObjects(objects);

  const away = (extra: string) =>
    `transition-[opacity,transform] duration-300 [transition-timing-function:steps(4)] ${
      sceneMode ? `pointer-events-none opacity-0 ${extra}` : 'pointer-events-auto'
    }`;

  return (
    <main className="pointer-events-none grid h-dvh min-w-[1024px] grid-cols-[300px_minmax(0,1fr)] gap-6 py-4 pr-6 pl-4">
      <aside
        aria-label="Sidebar"
        inert={sceneMode}
        className={`wood-scroll flex min-h-0 flex-col gap-3 overflow-x-hidden pr-1 pb-2 ${away('-translate-x-6')}`}
      >
        {sidebar}
      </aside>

      <div
        inert={sceneMode}
        className={`flex min-h-0 justify-center ${away('translate-y-6')}`}
        onFocus={(e) => setWriting(isWriting(e.target))}
        onBlur={(e) => {
          if (!isWriting(e.relatedTarget)) setWriting(false);
        }}
      >
        {children}
      </div>

      <button
        type="button"
        data-sound="tick"
        onClick={() => setScene(!sceneMode)}
        aria-pressed={sceneMode}
        className="px-frame px-btn pointer-events-auto fixed right-[72px] bottom-4 z-40 flex h-10 items-center gap-2 px-3 font-display text-base font-bold"
      >
        <LeafIcon className="text-meadow" />
        {sceneMode ? 'Show calendar & journal' : 'Enjoy the meadow'}
      </button>
    </main>
  );
}
