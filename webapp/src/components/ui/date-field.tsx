export function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min?: string;
  max: string;
  onChange: (date: string) => void;
}) {
  return (
    <label className="flex items-center gap-1 font-display text-xs font-bold text-ink-soft">
      {label}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="px-field px-2 py-1 font-display text-sm"
      />
    </label>
  );
}
