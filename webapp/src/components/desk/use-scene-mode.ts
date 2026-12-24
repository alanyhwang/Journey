import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

import { useSceneDim, useSceneObjects, useSceneRest } from '@/components/scene/scene-provider';

function isWritingField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && (target.type === 'text' || target.type === 'search'))
  );
}

function rememberSceneModeInUrl(on: boolean) {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set('scene', '1');
  else url.searchParams.delete('scene');
  window.history.replaceState(window.history.state, '', url.pathname + url.search);
}

export function useSceneMode(today: string) {
  const router = useRouter();
  const opensInSceneMode = useSearchParams().get('scene') === '1';
  const [sceneMode, setSceneMode] = useState(opensInSceneMode);
  const [writing, setWriting] = useState(false);

  const changeSceneMode = useCallback((on: boolean) => {
    setSceneMode(on);
    rememberSceneModeInUrl(on);
  }, []);

  const sceneObjects = useMemo(
    () =>
      sceneMode
        ? {
            onOpenCalendar: () => changeSceneMode(false),
            onOpenJournal: () => {
              setSceneMode(false);
              router.push(`/journal/${today}`);
            },
          }
        : null,
    [sceneMode, today, router, changeSceneMode],
  );

  useSceneRest(sceneMode);
  useSceneDim(writing && !sceneMode);
  useSceneObjects(sceneObjects);

  return {
    sceneMode,
    toggleSceneMode: () => changeSceneMode(!sceneMode),
    focusEntered: (target: EventTarget) => setWriting(isWritingField(target)),
    focusLeft: (nextTarget: EventTarget | null) => {
      if (!isWritingField(nextTarget)) setWriting(false);
    },
  };
}
