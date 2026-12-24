import type { TagCount } from '@journey/backend/shared';

import { DateField } from '@/components/ui/date-field';
import { SearchIcon } from '@/components/ui/icons';
import {
  hasFilters,
  moodRangeFilters,
  moodRangeOf,
  NO_FILTERS,
  type SearchFilters,
} from '@/lib/search-filters';

const FIELD = 'px-field px-2 py-1 font-display text-sm';

const ENTRY_TYPES = [
  { value: null, label: 'All' },
  { value: 'gratitude', label: 'Gratitude' },
  { value: 'reframe', label: 'Reframes' },
] as const;

const MOODS = [
  { value: '', label: 'Any mood' },
  { value: '4-5', label: 'Bright days (4–5)' },
  { value: '2-3', label: 'In between (2–3)' },
  { value: '0-1', label: 'Hard days (0–1)' },
];

export function SearchToolbar({
  filters,
  tags,
  today,
  onQueryChange,
  onFiltersChange,
}: {
  filters: SearchFilters;
  tags: TagCount[];
  today: string;
  onQueryChange: (query: string) => void;
  onFiltersChange: (patch: Partial<SearchFilters>) => void;
}) {
  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-2">
      <label className="px-field flex items-center gap-2 px-2 py-1">
        <SearchIcon className="text-ink-soft" />
        <span className="sr-only">Search your journal</span>
        <input
          type="search"
          value={filters.q}
          autoFocus
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search everything you’ve written…"
          className="min-w-0 flex-1 bg-transparent font-hand text-2xl outline-none placeholder:text-ink-soft/60"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Entry type" className="flex gap-1">
          {ENTRY_TYPES.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={filters.type === value}
              data-sound="tick"
              onClick={() => onFiltersChange({ type: value })}
              className="px-frame px-frame-sm px-btn m-1 px-2 py-0.5 font-display text-xs font-bold aria-checked:bg-sunshine"
            >
              {label}
            </button>
          ))}
        </div>
        <select
          aria-label="Tag"
          value={filters.tag ?? ''}
          onChange={(e) => onFiltersChange({ tag: e.target.value || null })}
          className={FIELD}
        >
          <option value="">Any tag</option>
          {tags.map((t) => (
            <option key={t.name} value={t.name}>
              #{t.name} ({t.count})
            </option>
          ))}
        </select>
        <select
          aria-label="Mood"
          value={moodRangeOf(filters)}
          onChange={(e) => onFiltersChange(moodRangeFilters(e.target.value))}
          className={FIELD}
        >
          {MOODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Season"
          value={filters.season ?? ''}
          onChange={(e) =>
            onFiltersChange({ season: (e.target.value || null) as SearchFilters['season'] })
          }
          className={FIELD}
        >
          <option value="">Any season</option>
          <option value="winter">Winter</option>
          <option value="spring">Spring</option>
          <option value="summer">Summer</option>
          <option value="autumn">Autumn</option>
        </select>
        <DateField
          label="From"
          value={filters.from ?? ''}
          max={today}
          onChange={(from) => onFiltersChange({ from: from || null })}
        />
        <DateField
          label="to"
          value={filters.to ?? ''}
          max={today}
          onChange={(to) => onFiltersChange({ to: to || null })}
        />
        {hasFilters(filters) ? (
          <button
            type="button"
            data-sound="tick"
            onClick={() => onFiltersChange(NO_FILTERS)}
            className="px-1 font-display text-xs font-bold text-meadow hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>
    </form>
  );
}
