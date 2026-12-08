'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

import { PixelArt } from '@/components/ui/pixel-art';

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
    <div
      ref={wrapper}
      className="fixed right-4 bottom-3 z-40 flex flex-col items-end gap-2 print:hidden"
    >
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Sound & comfort"
          className="px-frame px-paper m-1 w-[300px] p-5"
        >
          <p className="font-display text-2xl font-bold">Sound & comfort</p>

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
              <legend className="mb-1 text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
                Typing style
              </legend>
              {STYLES.map((s) => (
                <label
                  key={s.value}
                  className="flex cursor-pointer items-center gap-2 font-hand text-xl"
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
              <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
                Sounds volume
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
              label="Ambient music"
              checked={p.ambientSoundEnabled}
              onChange={(v) => void update({ ambientSoundEnabled: v })}
            />
            <label className={`flex flex-col gap-1 ${p.ambientSoundEnabled ? '' : 'opacity-50'}`}>
              <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
                Music volume
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={p.ambientVolume}
                disabled={!p.ambientSoundEnabled}
                onChange={(e) => void update({ ambientVolume: Number(e.target.value) })}
                className="accent-meadow"
              />
            </label>
            <Toggle
              label="Nature sounds"
              checked={p.natureSoundEnabled}
              onChange={(v) => void update({ natureSoundEnabled: v })}
            />
            <label className={`flex flex-col gap-1 ${p.natureSoundEnabled ? '' : 'opacity-50'}`}>
              <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
                Nature volume (follows the season)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={p.natureVolume}
                disabled={!p.natureSoundEnabled}
                onChange={(e) => void update({ natureVolume: Number(e.target.value) })}
                className="accent-meadow"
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
          <Link
            href="/settings"
            data-sound="tick"
            onClick={() => setOpen(false)}
            className="mt-4 block border-t-2 border-dashed border-[#e3d6bc] pt-3 text-sm font-bold text-meadow hover:underline"
          >
            AI helper & more settings →
          </Link>
        </div>
      ) : null}

      <div className="flex items-center">
        <button
          type="button"
          aria-label="Ambient music"
          aria-pressed={p.ambientSoundEnabled}
          title={p.ambientSoundEnabled ? 'Turn the music off' : 'Play cozy ambient music'}
          data-sound="tick"
          onClick={() => void update({ ambientSoundEnabled: !p.ambientSoundEnabled })}
          className={`px-frame px-btn m-1 flex size-10 items-center justify-center ${
            p.ambientSoundEnabled ? 'bg-[#fff1c4] text-meadow' : 'text-ink-soft'
          }`}
        >
          <NoteIcon />
        </button>
        <button
          type="button"
          aria-label="Sound & comfort settings"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          data-sound="tick"
          onClick={() => setOpen((v) => !v)}
          className="px-frame px-btn m-1 flex size-10 items-center justify-center"
        >
          <WindChimeIcon muted={!p.uiSoundEnabled && !p.typingSoundEnabled} />
        </button>
      </div>
    </div>
  );
}

/** A pixel eighth-note pair for the ambient-music button. */
function NoteIcon() {
  return (
    <PixelArt
      scale={2}
      colors={{ k: 'currentColor' }}
      grid={[
        '...kkkkkk',
        '...kkkkkk',
        '...k....k',
        '...k....k',
        '...k....k',
        '.kkk..kkk',
        'kkkk.kkkk',
        'kkkk.kkkk',
        '.kk...kk.',
      ]}
    />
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
    <label className="flex cursor-pointer items-center justify-between gap-3 font-hand text-xl">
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
        className="relative h-6 w-11 shrink-0 border-[3px] border-ink bg-[#e6dcc6] peer-checked:bg-leaf peer-focus-visible:outline-3 peer-focus-visible:outline-meadow after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:bg-paper after:shadow-[inset_-2px_-2px_0_rgb(58_42_30/0.25)] after:[transition:transform_120ms_steps(3)] peer-checked:after:translate-x-[19px]"
      />
    </label>
  );
}

const CHIME = [
  '.....kkkkkkkkk.....',
  '...kk....k....kk...',
  '..k.k....k....k.k..',
  '....k....k....k....',
  '....k....k....k....',
  '...kbk...k....k....',
  '...kbk..kyk..krk...',
  '...kbk..kyk..krk...',
  '...kkk..kyk..krk...',
  '........kyk..kkk...',
  '........kkk........',
];

/** Pixel wind chime (sky, sunshine and rose tubes); a red slash when all sound is off. */
function WindChimeIcon({ muted }: { muted: boolean }) {
  return (
    <span className="relative">
      <PixelArt
        grid={CHIME}
        scale={2}
        colors={{ k: '#3A2A1E', b: '#A9D8F0', y: '#F6C744', r: '#E58C8A' }}
      />
      {muted ? (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-0 h-[3px] w-full -rotate-45 bg-[#a3402c]"
        />
      ) : null}
    </span>
  );
}
