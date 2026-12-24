import { EYEBROW } from '@/components/ui/text-styles';

export function VolumeSlider({
  label,
  value,
  enabled = true,
  accent = 'accent-meadow',
  onChange,
  onRelease,
}: {
  label: string;
  value: number;
  enabled?: boolean;
  accent?: 'accent-meadow' | 'accent-oak';
  onChange: (volume: number) => void;
  onRelease?: () => void;
}) {
  return (
    <label className={`flex flex-col gap-1 ${enabled ? '' : 'opacity-50'}`}>
      <span className={EYEBROW}>{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        disabled={!enabled}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onRelease}
        className={accent}
      />
    </label>
  );
}
