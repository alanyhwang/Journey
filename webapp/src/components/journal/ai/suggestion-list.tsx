import { thinkingTrap } from '@journey/backend/shared';

export function SuggestionList({
  traps,
  suggestions,
  onUseReframe,
}: {
  traps: string[];
  suggestions: string[];
  onUseReframe: (text: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {traps.length > 0 ? (
        <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink-soft">
          Possible thinking traps:
          {traps.map((id) => (
            <span
              key={id}
              title={thinkingTrap(id)?.hint}
              className="bg-[#efe3c8] px-2 py-0.5 text-ink"
            >
              {thinkingTrap(id)?.name ?? id}
            </span>
          ))}
        </p>
      ) : null}
      <ul aria-label="Suggested reframes" className="flex flex-col gap-2">
        {suggestions.map((suggestion) => (
          <li
            key={suggestion}
            className="flex items-start justify-between gap-3 bg-paper px-3 py-2"
          >
            <span className="font-hand text-[22px] leading-[22px]">{suggestion}</span>
            <button
              type="button"
              data-sound="pop"
              onClick={() => onUseReframe(suggestion)}
              aria-label={`Use this reframe: ${suggestion}`}
              className="px-frame px-frame-sm px-flat px-leaf m-1 shrink-0 cursor-pointer px-2 py-0.5 text-xs font-bold"
            >
              Use this
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
