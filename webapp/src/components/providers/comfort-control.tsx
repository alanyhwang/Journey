'use client';

import { useId, useRef, useState } from 'react';

import { useDismiss } from '@/hooks/use-dismiss';

import { NoteIcon, WindChimeIcon } from './comfort-icons';
import { ComfortPanel } from './comfort-panel';
import { usePreferences } from './preferences-provider';

export function ComfortControl() {
  const { preferences, update } = usePreferences();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(wrapper, open, close);

  return (
    <div
      ref={wrapper}
      className="fixed right-4 bottom-3 z-40 flex flex-col items-end gap-2 print:hidden"
    >
      {open ? <ComfortPanel id={panelId} onClose={close} /> : null}

      <div className="flex items-center">
        <button
          type="button"
          aria-label="Ambient music"
          aria-pressed={preferences.ambientSoundEnabled}
          title={preferences.ambientSoundEnabled ? 'Turn the music off' : 'Play cozy ambient music'}
          data-sound="tick"
          onClick={() => void update({ ambientSoundEnabled: !preferences.ambientSoundEnabled })}
          className={`px-frame px-btn m-1 flex size-10 items-center justify-center ${
            preferences.ambientSoundEnabled ? 'bg-[#fff1c4] text-meadow' : 'text-ink-soft'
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
          <WindChimeIcon muted={!preferences.uiSoundEnabled && !preferences.typingSoundEnabled} />
        </button>
      </div>
    </div>
  );
}
