import type { Preferences } from '@journey/backend/shared';
import { useEffect } from 'react';

import { getAmbientMusic } from '@/lib/sound/ambient';
import { getSoundEngine } from '@/lib/sound/engine';
import { getNatureSounds } from '@/lib/sound/nature';

export function useAppliedPreferences(preferences: Preferences) {
  useEffect(() => {
    getSoundEngine().setVolume(preferences.uiVolume);
    getAmbientMusic().setVolume(preferences.ambientVolume);
    getAmbientMusic().setEnabled(preferences.ambientSoundEnabled);
    getNatureSounds().setVolume(preferences.natureVolume);
    getNatureSounds().setEnabled(preferences.natureSoundEnabled);
    document.documentElement.dataset.reducedMotion = String(preferences.reducedMotion);
  }, [preferences]);
}
