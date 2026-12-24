'use client';

import { LeafIcon } from '@/components/ui/icons';

import { useJournalDrag } from './use-journal-drag';
import { useSceneMode } from './use-scene-mode';

export function DeskShell({
  today,
  sidebar,
  children,
}: {
  today: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const { sceneMode, toggleSceneMode, focusEntered, focusLeft } = useSceneMode(today);
  const { journalRef, offset, startDrag, drag, endDrag, moveWithKeys } = useJournalDrag();

  const away = (extra: string) =>
    `transition-[opacity,transform] duration-300 [transition-timing-function:steps(4)] ${
      sceneMode ? `opacity-0 ${extra}` : ''
    }`;

  return (
    <main className="pointer-events-none grid h-dvh min-w-[1024px] grid-cols-[300px_minmax(0,1fr)] gap-6 py-4 pr-6 pl-4">
      <aside
        aria-label="Sidebar"
        data-desk-sidebar
        inert={sceneMode}
        className={`wood-scroll flex min-h-0 flex-col gap-3 overflow-x-hidden pr-1 pb-2 ${away('-translate-x-6')} ${sceneMode ? 'pointer-events-none' : 'pointer-events-auto'}`}
      >
        {sidebar}
        <div data-decor-slot className="flex min-h-0 flex-1 flex-col empty:hidden" />
      </aside>

      <div
        inert={sceneMode}
        className={`flex min-h-0 items-center justify-center ${away('translate-y-6')} pointer-events-none`}
      >
        <div
          ref={journalRef}
          data-testid="journal"
          className={`flex w-full max-w-[860px] data-dragging:z-30 data-dragging:[will-change:translate] ${sceneMode ? '' : 'pointer-events-auto'}`}
          style={{ translate: `${offset.x}px ${offset.y}px` }}
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={moveWithKeys}
          onFocus={(e) => focusEntered(e.target)}
          onBlur={(e) => focusLeft(e.relatedTarget)}
        >
          {children}
        </div>
      </div>

      <button
        type="button"
        data-sound="tick"
        onClick={toggleSceneMode}
        aria-pressed={sceneMode}
        className="px-frame px-btn pointer-events-auto fixed right-[120px] bottom-4 z-40 flex h-10 items-center gap-2 px-3 font-display text-base font-bold"
      >
        <LeafIcon className="text-meadow" />
        {sceneMode ? 'Show calendar & journal' : 'Enjoy the meadow'}
      </button>
    </main>
  );
}
