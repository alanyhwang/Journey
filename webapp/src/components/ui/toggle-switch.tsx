export function ToggleSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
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
