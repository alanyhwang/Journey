import type { SoundName } from './engine';

export type TypingStyle = 'pencil' | 'keyboard' | 'typewriter';

export function typingSoundFor(key: string, style: TypingStyle): SoundName | null {
  const isChar = key.length === 1;
  if (isChar) return style === 'pencil' ? 'pencil' : style === 'keyboard' ? 'key' : 'type';
  if (key === 'Backspace' || key === 'Delete') {
    return style === 'pencil' ? 'eraser' : style === 'keyboard' ? 'key-back' : 'type-back';
  }
  if (key === 'Enter')
    return style === 'typewriter' ? 'ding' : style === 'keyboard' ? 'key' : 'pencil';
  return null;
}

const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'email', 'url']);

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).tagName !== 'string') return false;
  const el = target as HTMLInputElement | HTMLTextAreaElement;
  if (el.readOnly || el.disabled) return false;
  if (el.tagName === 'TEXTAREA') return true;
  return (
    el.tagName === 'INPUT' && TEXT_INPUT_TYPES.has((el.getAttribute('type') ?? '').toLowerCase())
  );
}

export function createThrottle(intervalMs: number, now: () => number = () => performance.now()) {
  let last = -Infinity;
  return () => {
    const t = now();
    if (t - last < intervalMs) return false;
    last = t;
    return true;
  };
}
