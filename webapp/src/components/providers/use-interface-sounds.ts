import type { Preferences } from '@journey/backend/shared';
import { useEffect, type RefObject } from 'react';

import { getSoundEngine, type SoundName } from '@/lib/sound/engine';
import { createThrottle, isTypingTarget, typingSoundFor } from '@/lib/sound/typing';

const TYPING_THROTTLE_MS = 30;

const isKeyboardClick = (e: MouseEvent) => e.detail === 0;

function soundOf(target: EventTarget | null): SoundName | null {
  const element = (target as Element | null)?.closest?.('[data-sound]');
  if (!element || element.matches(':disabled, [aria-disabled="true"]')) return null;
  return element.getAttribute('data-sound') as SoundName;
}

export function useInterfaceSounds(preferences: RefObject<Preferences>) {
  useEffect(() => {
    const engine = getSoundEngine();
    const typingThrottle = createThrottle(TYPING_THROTTLE_MS);

    const playSoundOf = (target: EventTarget | null) => {
      if (!preferences.current.uiSoundEnabled) return;
      const sound = soundOf(target);
      if (sound) engine.play(sound);
    };
    const onPointerDown = (e: PointerEvent) => {
      engine.unlock();
      if (e.button === 0) playSoundOf(e.target);
    };
    const onClick = (e: MouseEvent) => {
      if (isKeyboardClick(e)) playSoundOf(e.target);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      engine.unlock();
      const { typingSoundEnabled, typingSoundStyle } = preferences.current;
      if (!typingSoundEnabled || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!isTypingTarget(e.target)) return;
      const sound = typingSoundFor(e.key, typingSoundStyle);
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
  }, [preferences]);
}
