import { THINKING_TRAPS } from '@journey/backend/shared';

import { EYEBROW } from '@/components/ui/text-styles';

export function TrapPicker({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (trapId: string, noticed: boolean) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={`mb-1 ${EYEBROW}`}>
        Thinking traps you noticed <span className="font-normal normal-case">(optional)</span>
      </legend>
      <div className="flex flex-wrap gap-1">
        {THINKING_TRAPS.map((trap) => (
          <label
            data-sound="tick"
            key={trap.id}
            title={trap.hint}
            className="px-frame px-frame-sm px-flat m-1 cursor-pointer bg-page px-2 py-0.5 text-sm font-bold select-none hover:bg-[#fff2cf] has-checked:bg-[#efe3c8] has-focus-visible:outline-3 has-focus-visible:outline-meadow"
          >
            <input
              type="checkbox"
              name="thinkingTraps"
              value={trap.id}
              checked={selected.includes(trap.id)}
              onChange={(e) => onToggle(trap.id, e.target.checked)}
              className="sr-only"
            />
            {trap.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
