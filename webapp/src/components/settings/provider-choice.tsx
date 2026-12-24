import { CloudIcon, HomeIcon } from '@/components/ui/icons';

export function ProviderChoice({
  id,
  checked,
  title,
  note,
  local,
  disabled,
  onSelect,
}: {
  id: string;
  checked: boolean;
  title: string;
  note: string | null;
  local?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex items-start gap-3 px-3 py-2 ${checked ? 'bg-[#fff1c4]' : ''} ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-[#f3e6cf]'
      }`}
    >
      <input
        type="radio"
        name="ai-provider"
        value={id}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-1.5 accent-meadow"
      />
      <span className="flex flex-col">
        <span className="flex items-center gap-2 font-display font-bold">
          {local === undefined ? null : local ? <HomeIcon scale={1} /> : <CloudIcon scale={1} />}
          {title}
        </span>
        {note ? <span className="text-xs text-ink-soft">{note}</span> : null}
      </span>
    </label>
  );
}
