import { describe, expect, it } from 'vitest';

import { createThrottle, isTypingTarget, typingSoundFor } from '@/lib/sound/typing';

describe('typingSoundFor', () => {
  it.each([
    ['a', 'pencil', 'pencil'],
    [' ', 'pencil', 'pencil'],
    ['Backspace', 'pencil', 'eraser'],
    ['Enter', 'pencil', 'pencil'],
    ['a', 'keyboard', 'key'],
    ['Delete', 'keyboard', 'key-back'],
    ['a', 'typewriter', 'type'],
    ['Backspace', 'typewriter', 'type-back'],
    ['Enter', 'typewriter', 'ding'],
  ] as const)('%j with %s → %s', (key, style, sound) => {
    expect(typingSoundFor(key, style)).toBe(sound);
  });

  it('keeps navigation and modifier keys silent', () => {
    for (const key of ['ArrowLeft', 'Shift', 'Tab', 'Escape', 'Meta', 'F5']) {
      expect(typingSoundFor(key, 'pencil'), key).toBeNull();
    }
  });
});

describe('isTypingTarget', () => {
  const el = (tagName: string, attrs: Record<string, string> = {}, extra = {}) => ({
    tagName,
    readOnly: false,
    disabled: false,
    getAttribute: (name: string) => attrs[name] ?? null,
    ...extra,
  });

  it('is true for textareas and text inputs only', () => {
    expect(isTypingTarget(el('TEXTAREA') as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget(el('INPUT', { type: 'text' }) as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget(el('INPUT') as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget(el('INPUT', { type: 'checkbox' }) as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(el('BUTTON') as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(el('TEXTAREA', {}, { readOnly: true }) as unknown as EventTarget)).toBe(
      false,
    );
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('createThrottle', () => {
  it('allows one event per interval', () => {
    let t = 0;
    const ok = createThrottle(30, () => t);
    expect(ok()).toBe(true);
    t = 10;
    expect(ok()).toBe(false);
    t = 31;
    expect(ok()).toBe(true);
  });
});
