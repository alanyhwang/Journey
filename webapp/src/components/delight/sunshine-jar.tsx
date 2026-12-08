'use client';

import type { SunshineNote } from '@journey/backend/shared';
import Link from 'next/link';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';

import { openSunshineJarAction } from '@/app/actions/delight';
import { usePreferences } from '@/components/providers/preferences-provider';
import { useSceneJar } from '@/components/scene/scene-provider';
import { FlowerRow } from '@/components/ui/felt-flower';
import { PixelArt } from '@/components/ui/pixel-art';
import { formatLongDate } from '@/lib/format-date';
import { JAR, JAR_COLORS } from '@/lib/pixel/props';

/**
 * The sunshine jar (plan §3.8): pull a past gratitude or finished reframe out of the jar as
 * a folded note that unfolds. It lives on the log in the meadow and on the desk's shelf, and
 * is offered gently after a low-mood entry.
 */

interface SunshineContextValue {
  open: () => void;
  /** After a low-mood entry: "Want a little sunshine from your past self?" */
  offer: () => void;
}

const SunshineContext = createContext<SunshineContextValue | null>(null);

export function useSunshine(): SunshineContextValue | null {
  return useContext(SunshineContext);
}

type Shown = { note: SunshineNote | null } | { error: string };

export function SunshineProvider({
  today,
  children,
}: {
  today: string;
  children: React.ReactNode;
}) {
  const { play } = usePreferences();
  const [shown, setShown] = useState<Shown | null>(null);
  const [offered, setOffered] = useState(false);
  const [pending, startTransition] = useTransition();

  const open = useCallback(() => {
    setOffered(false);
    play('jar');
    startTransition(async () => {
      const result = await openSunshineJarAction();
      setShown(result.ok ? { note: result.note } : { error: result.error });
    });
  }, [play]);

  const offer = useCallback(() => setOffered(true), []);
  useSceneJar(open);

  const value = useMemo(() => ({ open, offer }), [open, offer]);

  return (
    <SunshineContext.Provider value={value}>
      {children}
      {offered ? <SunshineOffer onOpen={open} onLater={() => setOffered(false)} /> : null}
      {shown ? (
        <SunshineNoteDialog
          shown={shown}
          today={today}
          pending={pending}
          onAnother={open}
          onClose={() => setShown(null)}
        />
      ) : null}
    </SunshineContext.Provider>
  );
}

/** The shelf button in the sidebar. */
export function SunshineJarButton() {
  const sunshine = useSunshine();
  return (
    <button
      type="button"
      onClick={() => sunshine?.open()}
      className="px-frame px-btn m-1 flex flex-1 items-center justify-center gap-2 px-2 py-1.5 font-display text-sm font-bold"
    >
      <PixelArt grid={JAR} colors={JAR_COLORS} scale={2} className="jar-glow" />
      Sunshine jar
    </button>
  );
}

function SunshineOffer({ onOpen, onLater }: { onOpen: () => void; onLater: () => void }) {
  return (
    <aside
      aria-label="A little sunshine"
      className="reward-pop px-frame pointer-events-auto fixed bottom-4 left-[calc(340px+(100vw-364px)/2)] z-50 m-1 flex max-h-24 w-[min(460px,calc(100vw-380px))] -translate-x-1/2 items-center gap-3 bg-paper p-3"
    >
      <PixelArt grid={JAR} colors={JAR_COLORS} scale={3} className="jar-glow shrink-0" />
      <p className="flex-1 font-hand text-xl leading-tight">
        Want a little sunshine from your past self?
      </p>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={onOpen}
          className="px-frame px-frame-sm px-wood m-1 px-3 py-1 font-display text-sm font-bold"
        >
          Open the jar
        </button>
        <button
          type="button"
          data-sound="tick"
          onClick={onLater}
          className="px-2 py-0.5 font-display text-xs font-bold text-ink-soft hover:text-ink"
        >
          Not now
        </button>
      </div>
    </aside>
  );
}

function SunshineNoteDialog({
  shown,
  today,
  pending,
  onAnother,
  onClose,
}: {
  shown: Shown;
  today: string;
  pending: boolean;
  onAnother: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const note = 'note' in shown ? shown.note : null;
  // Re-key on each note so it unfolds again.
  const key = note?.entryId ?? ('error' in shown ? 'error' : 'empty');

  return (
    <dialog
      ref={ref}
      aria-labelledby="sunshine-title"
      onClose={onClose}
      className="paper-dialog pointer-events-auto m-auto w-[min(480px,92vw)] bg-transparent p-0 text-ink backdrop:bg-[rgb(58_42_30/0.35)]"
    >
      <div key={key} className="note-unfold px-frame px-ruled m-2 bg-paper px-6 pt-5 pb-4">
        <h2 id="sunshine-title" className="font-display text-lg font-bold text-meadow">
          {note ? 'A note from your past self' : 'The sunshine jar'}
        </h2>
        {'error' in shown ? (
          <p role="alert" className="mt-3 font-hand text-2xl">
            {shown.error}
          </p>
        ) : note ? (
          <>
            <p className="mt-1 font-display text-sm text-ink-soft">
              {formatLongDate(note.date, today)}
            </p>
            {note.type === 'gratitude' ? (
              <p className="mt-3 font-hand text-2xl leading-[28px] whitespace-pre-wrap">
                “{note.text}”
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 font-hand text-2xl leading-[28px]">
                <p className="whitespace-pre-wrap text-ink-soft">{note.text}</p>
                {note.reframe?.thought ? (
                  <p className="whitespace-pre-wrap text-ink-soft line-through decoration-2">
                    {note.reframe.thought}
                  </p>
                ) : null}
                <p className="whitespace-pre-wrap">☀ {note.reframe?.reframe}</p>
              </div>
            )}
            {note.mood !== null ? (
              <div className="mt-2">
                <FlowerRow value={note.mood} />
              </div>
            ) : null}
          </>
        ) : (
          <p className="mt-3 font-hand text-2xl leading-[28px]">
            The jar is still empty. Every gratitude you write (and every reframe you finish) adds a
            little sunshine for later.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {note ? (
            <>
              <Link
                href={`/journal/${note.date}`}
                data-sound="tick"
                onClick={() => ref.current?.close()}
                className="px-2 py-1 font-display text-sm font-bold text-meadow hover:underline"
              >
                Open that day →
              </Link>
              <button
                type="button"
                disabled={pending}
                onClick={onAnother}
                className="px-frame px-frame-sm px-btn m-1 px-3 py-1 font-display text-sm font-bold"
              >
                {pending ? 'Opening…' : 'Another note'}
              </button>
            </>
          ) : null}
          <button
            type="button"
            data-sound="wood"
            onClick={() => ref.current?.close()}
            className="px-frame px-frame-sm px-wood m-1 px-4 py-1 font-display text-sm font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
