'use client';

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from 'react';

import { openSunshineJarAction } from '@/app/actions/delight';
import { usePreferences } from '@/components/providers/preferences-provider';
import { useSceneJar } from '@/components/scene/scene-provider';
import { PixelArt } from '@/components/ui/pixel-art';
import { JAR, JAR_COLORS } from '@/lib/pixel/props';

import { SunshineNoteDialog, type JarContents } from './sunshine-note-dialog';
import { SunshineOffer } from './sunshine-offer';

interface SunshineContextValue {
  open: () => void;
  offer: () => void;
}

const SunshineContext = createContext<SunshineContextValue | null>(null);

export function useSunshine(): SunshineContextValue | null {
  return useContext(SunshineContext);
}

async function reachIntoJar(): Promise<JarContents> {
  const result = await openSunshineJarAction();
  if (!result.ok) return { status: 'error', message: result.error };
  return result.note ? { status: 'note', note: result.note } : { status: 'empty' };
}

export function SunshineProvider({
  today,
  children,
}: {
  today: string;
  children: React.ReactNode;
}) {
  const { play } = usePreferences();
  const [contents, setContents] = useState<JarContents | null>(null);
  const [offered, setOffered] = useState(false);
  const [pending, startTransition] = useTransition();

  const open = useCallback(() => {
    setOffered(false);
    play('jar');
    startTransition(async () => {
      setContents(await reachIntoJar());
    });
  }, [play]);

  const offer = useCallback(() => setOffered(true), []);
  useSceneJar(open);

  const value = useMemo(() => ({ open, offer }), [open, offer]);

  return (
    <SunshineContext.Provider value={value}>
      {children}
      {offered ? <SunshineOffer onOpen={open} onLater={() => setOffered(false)} /> : null}
      {contents ? (
        <SunshineNoteDialog
          contents={contents}
          today={today}
          pending={pending}
          onAnother={open}
          onClose={() => setContents(null)}
        />
      ) : null}
    </SunshineContext.Provider>
  );
}

export function SunshineJarButton() {
  const sunshine = useSunshine();
  return (
    <button
      type="button"
      onClick={() => sunshine?.open()}
      className="px-frame px-btn m-1 flex items-center justify-center gap-2 px-2 py-1.5 font-display text-sm font-bold"
    >
      <PixelArt grid={JAR} colors={JAR_COLORS} scale={2} className="jar-glow" />
      Sunshine jar
    </button>
  );
}
