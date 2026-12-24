'use client';

import type { SearchView as SearchData, TagCount } from '@journey/backend/shared';

import { DeskPanel } from '@/components/desk/desk-panel';
import { SearchIcon } from '@/components/ui/icons';
import type { SearchFilters } from '@/lib/search-filters';

import { SearchResultCard } from './search-result-card';
import { SearchToolbar } from './search-toolbar';
import { useSearchFilters } from './use-search-filters';

export function SearchView({
  filters: filtersInUrl,
  view,
  tags,
  today,
}: {
  filters: SearchFilters;
  view: SearchData;
  tags: TagCount[];
  today: string;
}) {
  const { filters, pending, changeQuery, changeFilters } = useSearchFilters(filtersInUrl);
  const count = view.results.length;
  return (
    <DeskPanel
      title="Search"
      subtitle={
        view.searched
          ? `${count}${view.more ? '+' : ''} ${count === 1 ? 'entry' : 'entries'} found`
          : 'Your latest entries'
      }
      icon={<SearchIcon scale={3} className="text-cream" />}
      backHref={`/journal/${today}`}
      tone="sky"
      toolbar={
        <SearchToolbar
          filters={filters}
          tags={tags}
          today={today}
          onQueryChange={changeQuery}
          onFiltersChange={changeFilters}
        />
      }
    >
      <div aria-busy={pending} className={pending ? 'opacity-70' : undefined}>
        {count === 0 ? (
          <p className="mt-8 text-center font-hand text-2xl leading-snug text-ink-soft">
            {view.searched
              ? 'Nothing matches that yet. Try fewer words or filters.'
              : 'Nothing written yet. Your entries will show up here.'}
          </p>
        ) : (
          <ol aria-label="Search results" className="grid gap-3 md:grid-cols-2">
            {view.results.map((r) => (
              <li key={r.entryId}>
                <SearchResultCard result={r} today={today} />
              </li>
            ))}
          </ol>
        )}
        {view.more ? (
          <p className="mt-4 text-center font-hand text-xl text-ink-soft">
            Showing the first {count}. Add a word or a filter to narrow it down.
          </p>
        ) : null}
      </div>
    </DeskPanel>
  );
}
