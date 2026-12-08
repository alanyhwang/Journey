'use client';

import type { Preferences, PreferencesPatch } from '@journey/backend/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { updatePreferencesAction } from '@/app/actions/preferences';
import { getAmbientMusic } from '@/lib/sound/ambient';
import { getNatureSounds } from '@/lib/sound/nature';
import { getSoundEngine, type SoundName } from '@/lib/sound/engine';
import { createThrottle, isTypingTarget, typingSoundFor } from '@/lib/sound/typing';

interface PreferencesContextValue {
  preferences: Preferences;
  update: (patch: PreferencesPatch) => Promise<void>;
  /** Plays a UI sound if UI sounds are on. */
  play: (name: SoundName) => void;
  /** App setting or the OS "reduce motion" preference. */
  reducedMotion: boolean;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return value;
}

/**
 * App-wide comfort preferences (plan §3.12–3.13), seeded from the server.
 *
 * Sounds are wired up declaratively: any element with `data-sound="wood|tick|pop|…"` plays
 * that sound when pressed, and typing in a text field plays the chosen typing style —
 * components don't need to call anything.
 */
export function PreferencesProvider({
  initial,
  children,
}: {
  initial: Preferences;
  children: React.ReactNode;
}) {
  const [preferences, setPreferences] = useState(initial);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const prefsRef = useRef(preferences);

  useEffect(() => {
    prefsRef.current = preferences;
    getSoundEngine().setVolume(preferences.uiVolume);
    // Cozy background music (off by default, D22); it starts after the first click/keypress.
    getAmbientMusic().setVolume(preferences.ambientVolume);
    getAmbientMusic().setEnabled(preferences.ambientSoundEnabled);
    getNatureSounds().setVolume(preferences.natureVolume);
    getNatureSounds().setEnabled(preferences.natureSoundEnabled);
    document.documentElement.dataset.reducedMotion = String(preferences.reducedMotion);
  }, [preferences]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setOsReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const engine = getSoundEngine();
    const typingThrottle = createThrottle(30);

    const soundOf = (target: EventTarget | null): SoundName | null => {
      const el = (target as Element | null)?.closest?.('[data-sound]');
      if (!el || el.matches(':disabled, [aria-disabled="true"]')) return null;
      return el.getAttribute('data-sound') as SoundName;
    };

    // Press sounds fire on pointer-down so they feel physical; keyboard "clicks" use click.
    const onPointerDown = (e: PointerEvent) => {
      engine.unlock();
      if (e.button !== 0 || !prefsRef.current.uiSoundEnabled) return;
      const sound = soundOf(e.target);
      if (sound) engine.play(sound);
    };
    const onClick = (e: MouseEvent) => {
      if (e.detail !== 0 || !prefsRef.current.uiSoundEnabled) return; // detail 0 = keyboard
      const sound = soundOf(e.target);
      if (sound) engine.play(sound);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      engine.unlock();
      const p = prefsRef.current;
      if (!p.typingSoundEnabled || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!isTypingTarget(e.target)) return;
      const sound = typingSoundFor(e.key, p.typingSoundStyle);
      if (sound && typingThrottle()) engine.play(sound);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  const update = useCallback(async (patch: PreferencesPatch) => {
    const before = prefsRef.current;
    setPreferences({ ...before, ...patch }); // optimistic
    const result = await updatePreferencesAction(patch);
    if (result.ok) setPreferences(result.preferences);
    else setPreferences(before);
  }, []);

  const play = useCallback((name: SoundName) => {
    if (prefsRef.current.uiSoundEnabled) getSoundEngine().play(name);
  }, []);

  const value = useMemo(
    () => ({
      preferences,
      update,
      play,
      reducedMotion: preferences.reducedMotion || osReducedMotion,
    }),
    [preferences, update, play, osReducedMotion],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
