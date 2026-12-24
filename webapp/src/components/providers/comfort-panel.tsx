import Link from 'next/link';

import { EYEBROW } from '@/components/ui/text-styles';
import { ToggleSwitch } from '@/components/ui/toggle-switch';

import { usePreferences } from './preferences-provider';
import { VolumeSlider } from './volume-slider';

const TYPING_STYLES = [
  { value: 'pencil', label: 'Pencil on paper' },
  { value: 'keyboard', label: 'Soft keyboard' },
  { value: 'typewriter', label: 'Typewriter' },
] as const;

export function ComfortPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { preferences, update, play } = usePreferences();

  return (
    <div
      id={id}
      role="dialog"
      aria-label="Sound & comfort"
      className="px-frame px-paper m-1 w-[300px] p-5"
    >
      <p className="font-display text-2xl font-bold">Sound & comfort</p>

      <div className="mt-3 flex flex-col gap-3">
        <ToggleSwitch
          label="Button sounds"
          checked={preferences.uiSoundEnabled}
          onChange={(uiSoundEnabled) => void update({ uiSoundEnabled })}
        />
        <ToggleSwitch
          label="Typing sounds"
          checked={preferences.typingSoundEnabled}
          onChange={(typingSoundEnabled) => void update({ typingSoundEnabled })}
        />
        <fieldset
          disabled={!preferences.typingSoundEnabled}
          className="flex flex-col gap-1 pl-1 disabled:opacity-50"
        >
          <legend className={`mb-1 ${EYEBROW}`}>Typing style</legend>
          {TYPING_STYLES.map((style) => (
            <label
              key={style.value}
              className="flex cursor-pointer items-center gap-2 font-hand text-xl"
            >
              <input
                type="radio"
                name="typing-style"
                value={style.value}
                checked={preferences.typingSoundStyle === style.value}
                onChange={() => void update({ typingSoundStyle: style.value })}
                className="accent-meadow"
              />
              {style.label}
            </label>
          ))}
        </fieldset>
        <VolumeSlider
          label="Sounds volume"
          accent="accent-oak"
          value={preferences.uiVolume}
          onChange={(uiVolume) => void update({ uiVolume })}
          onRelease={() => play('wood')}
        />
        <ToggleSwitch
          label="Ambient music"
          checked={preferences.ambientSoundEnabled}
          onChange={(ambientSoundEnabled) => void update({ ambientSoundEnabled })}
        />
        <VolumeSlider
          label="Music volume"
          value={preferences.ambientVolume}
          enabled={preferences.ambientSoundEnabled}
          onChange={(ambientVolume) => void update({ ambientVolume })}
        />
        <ToggleSwitch
          label="Nature sounds"
          checked={preferences.natureSoundEnabled}
          onChange={(natureSoundEnabled) => void update({ natureSoundEnabled })}
        />
        <VolumeSlider
          label="Nature volume (follows the season)"
          value={preferences.natureVolume}
          enabled={preferences.natureSoundEnabled}
          onChange={(natureVolume) => void update({ natureVolume })}
        />
        <ToggleSwitch
          label="Calm motion (no page flips)"
          checked={preferences.reducedMotion}
          onChange={(reducedMotion) => void update({ reducedMotion })}
        />
        <ToggleSwitch
          label="Hide meadow animals"
          checked={preferences.hideAnimals}
          onChange={(hideAnimals) => void update({ hideAnimals })}
        />
      </div>
      <Link
        href="/settings"
        data-sound="tick"
        onClick={onClose}
        className="mt-4 block border-t-2 border-dashed border-[#e3d6bc] pt-3 text-sm font-bold text-meadow hover:underline"
      >
        AI helper & more settings →
      </Link>
    </div>
  );
}
