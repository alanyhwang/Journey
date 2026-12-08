'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import type { Hemisphere } from '@/lib/season';

/** Things the desk places in the meadow while it's put away (scene mode). */
export interface SceneObjects {
  /** Clicking the little calendar hanging on the tree. */
  onOpenCalendar: () => void;
  /** Clicking the book on the picnic blanket. */
  onOpenJournal: () => void;
}

interface SceneContextValue {
  /** Season position the scene should show (fractional 0-based month), or null for today. */
  focus: number | null;
  setFocus: (position: number | null) => void;
  /** Writing: the meadow softens, slows, and its animals can't be clicked (plan §4.3, D26). */
  dim: boolean;
  setDim: (dim: boolean) => void;
  /** Scene mode: ignore the focus and settle on today's season (plan §4.2). */
  rest: boolean;
  setRest: (rest: boolean) => void;
  objects: SceneObjects | null;
  setObjects: (objects: SceneObjects | null) => void;
  /** Opens the sunshine jar on the log (phase 7), when the desk has one. */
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

/** Ask the meadow to show a month/day's season while mounted (null → today). */
export function useSceneFocus(position: number | null) {
  const { setFocus } = useScene();
  useEffect(() => {
    setFocus(position);
    return () => setFocus(null);
  }, [position, setFocus]);
}

/** Dim the meadow while writing. */
export function useSceneDim(dim: boolean) {
  const { setDim } = useScene();
  useEffect(() => {
    setDim(dim);
    return () => setDim(false);
  }, [dim, setDim]);
}

/** While `rest` is true, the meadow drifts back to today's season (scene mode). */
export function useSceneRest(rest: boolean) {
  const { setRest } = useScene();
  useEffect(() => {
    setRest(rest);
    return () => setRest(false);
  }, [rest, setRest]);
}

/** Place clickable objects (calendar on the tree, book on the blanket) while mounted. */
export function useSceneObjects(objects: SceneObjects | null) {
  const { setObjects } = useScene();
  useEffect(() => {
    setObjects(objects);
    return () => setObjects(null);
  }, [objects, setObjects]);
}

/** Make the meadow's sunshine jar open this (while mounted). */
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
