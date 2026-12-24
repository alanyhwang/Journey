'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import type { Hemisphere } from '@/lib/season';

export interface SceneObjects {
  onOpenCalendar: () => void;
  onOpenJournal: () => void;
}

interface SceneContextValue {
  focus: number | null;
  setFocus: (position: number | null) => void;
  dim: boolean;
  setDim: (dim: boolean) => void;
  rest: boolean;
  setRest: (rest: boolean) => void;
  objects: SceneObjects | null;
  setObjects: (objects: SceneObjects | null) => void;
  jar: (() => void) | null;
  setJar: (open: (() => void) | null) => void;
  todayPosition: number;
  hemisphere: Hemisphere;
}

const SceneContext = createContext<SceneContextValue | null>(null);

export function useScene(): SceneContextValue {
  const value = useContext(SceneContext);
  if (!value) throw new Error('useScene must be used inside <SceneProvider>');
  return value;
}

export function useSceneFocus(position: number | null) {
  const { setFocus } = useScene();
  useEffect(() => {
    setFocus(position);
    return () => setFocus(null);
  }, [position, setFocus]);
}

export function useSceneDim(dim: boolean) {
  const { setDim } = useScene();
  useEffect(() => {
    setDim(dim);
    return () => setDim(false);
  }, [dim, setDim]);
}

export function useSceneRest(rest: boolean) {
  const { setRest } = useScene();
  useEffect(() => {
    setRest(rest);
    return () => setRest(false);
  }, [rest, setRest]);
}

export function useSceneObjects(objects: SceneObjects | null) {
  const { setObjects } = useScene();
  useEffect(() => {
    setObjects(objects);
    return () => setObjects(null);
  }, [objects, setObjects]);
}

export function useSceneJar(open: (() => void) | null) {
  const { setJar } = useScene();
  useEffect(() => {
    setJar(() => open);
    return () => setJar(null);
  }, [open, setJar]);
}

export function SceneProvider({
  todayPosition,
  hemisphere,
  children,
}: {
  todayPosition: number;
  hemisphere: Hemisphere;
  children: React.ReactNode;
}) {
  const [focus, setFocus] = useState<number | null>(null);
  const [dim, setDim] = useState(false);
  const [rest, setRest] = useState(false);
  const [objects, setObjects] = useState<SceneObjects | null>(null);
  const [jar, setJar] = useState<(() => void) | null>(null);

  const value = useMemo(
    () => ({
      focus,
      setFocus,
      dim,
      setDim,
      rest,
      setRest,
      objects,
      setObjects,
      jar,
      setJar,
      todayPosition,
      hemisphere,
    }),
    [focus, dim, rest, objects, jar, todayPosition, hemisphere],
  );
  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}
