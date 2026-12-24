'use client';

import type { Preferences, PreferencesPatch } from '@journey/backend/shared';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { updatePreferencesAction } from '@/app/actions/preferences';
import { useLatest } from '@/hooks/use-latest';
import { useMediaQuery } from '@/hooks/use-media-query';
import { getSoundEngine, type SoundName } from '@/lib/sound/engine';

import { useAppliedPreferences } from './use-applied-preferences';
import { useInterfaceSounds } from './use-interface-sounds';

interface PreferencesContextValue {
  preferences: Preferences;
  update: (patch: PreferencesPatch) => Promise<void>;
  play: (name: SoundName) => void;
  reducedMotion: boolean;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return value;
}

export function PreferencesProvider({
  initial,
  children,
}: {
  initial: Preferences;
  children: React.ReactNode;
}) {
  const [preferences, setPreferences] = useState(initial);
  const latest = useLatest(preferences);
  const systemReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const reducedMotion = preferences.reducedMotion || systemReducedMotion;

  useAppliedPreferences(preferences);
  useInterfaceSounds(latest);

  const update = useCallback(
    async (patch: PreferencesPatch) => {
      const before = latest.current;
      setPreferences({ ...before, ...patch });
      const result = await updatePreferencesAction(patch);
      setPreferences(result.ok ? result.preferences : before);
    },
    [latest],
  );

  const play = useCallback(
    (name: SoundName) => {
      if (latest.current.uiSoundEnabled) getSoundEngine().play(name);
    },
    [latest],
  );

  const value = useMemo(
    () => ({ preferences, update, play, reducedMotion }),
    [preferences, update, play, reducedMotion],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
