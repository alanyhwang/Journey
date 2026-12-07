'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { usePreferences } from './preferences-provider';

const STYLES = [
  { value: 'pencil', label: 'Pencil on paper' },
  { value: 'keyboard', label: 'Soft keyboard' },
  { value: 'typewriter', label: 'Typewriter' },
] as const;

/**
 * Wind-chime button (bottom-right on every page) opening the comfort panel:
 * UI sounds, typing sounds + style, volume and calm motion (plan §3.12–3.13).
 */
export function ComfortControl() {
  const { preferences: p, update, play } = usePreferences();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof PointerEvent && wrapper.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="fixed right-3 bottom-3 z-40 flex flex-col items-end gap-3">
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Sound & comfort"
          className="w-[300px] rounded-hand border-2 border-ink bg-paper bg-grain p-5 shadow-panel"
        >
          <p className="font-display text-3xl font-bold">Sound & comfort</p>

          <div className="mt-3 flex flex-col gap-3">
            <Toggle
              label="Button sounds"
              checked={p.uiSoundEnabled}
              onChange={(v) => void update({ uiSoundEnabled: v })}
            />
            <Toggle
              label="Typing sounds"
              checked={p.typingSoundEnabled}
              onChange={(v) => void update({ typingSoundEnabled: v })}
            />
            <fieldset
              disabled={!p.typingSoundEnabled}
              className="flex flex-col gap-1 pl-1 disabled:opacity-50"
            >
              <legend className="mb-1 text-xs font-extrabold tracking-[0.12em] text-ink-soft uppercase">
                Typing style
              </legend>
              {STYLES.map((s) => (
                <label
                  key={s.value}
                  className="flex cursor-pointer items-center gap-2 font-hand text-lg"
                >
                  <input
                    type="radio"
                    name="typing-style"
                    value={s.value}
                    checked={p.typingSoundStyle === s.value}
                    onChange={() => void update({ typingSoundStyle: s.value })}
                    className="accent-meadow"
                  />
                  {s.label}
                </label>
              ))}
            </fieldset>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-extrabold tracking-[0.12em] text-ink-soft uppercase">
                Volume
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={p.uiVolume}
                onChange={(e) => void update({ uiVolume: Number(e.target.value) })}
                onPointerUp={() => play('wood')}
                className="accent-oak"
              />
            </label>
            <Toggle
              label="Calm motion (no page flips)"
              checked={p.reducedMotion}
              onChange={(v) => void update({ reducedMotion: v })}
            />
            <Toggle
              label="Hide meadow animals"
              checked={p.hideAnimals}
              onChange={(v) => void update({ hideAnimals: v })}
            />
          </div>
        </div>
      ) : null}

      <button
        type="button"
        aria-label="Sound & comfort settings"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        data-sound="tick"
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-paper shadow-panel hover:bg-page"
      >
        <WindChimeIcon muted={!p.uiSoundEnabled && !p.typingSoundEnabled} />
      </button>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 font-hand text-lg">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        data-sound="tick"
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full border-2 border-ink bg-[#e6dcc6] transition-colors peer-checked:bg-leaf peer-focus-visible:outline-3 peer-focus-visible:outline-meadow after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-paper after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}

function WindChimeIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      aria-hidden="true"
      fill="none"
      stroke="#4A3527"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M5 6 Q13 1 21 6" />
      <path d="M13 2.5v1.5" />
      <path d="M8 5.5v9M13 4.5v12M18 5.5v8" />
      <rect x="6.6" y="14.5" width="2.8" height="5" rx="1.2" fill="#A9D8F0" />
      <rect x="11.6" y="16.5" width="2.8" height="6" rx="1.2" fill="#F6C744" />
      <rect x="16.6" y="13.5" width="2.8" height="4.5" rx="1.2" fill="#E58C8A" />
      {muted ? <path d="M3 23L23 3" stroke="#A3402C" strokeWidth="2.2" /> : null}
    </svg>
  );
}
