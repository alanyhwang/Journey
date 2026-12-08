'use client';

import {
  HIGHLIGHT_START,
  HIGHLIGHT_STOP,
  type SearchInput,
  type SearchResult,
  type SearchView as SearchData,
  type TagCount,
} from '@journey/backend/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';

import { DeskPanel } from '@/components/desk/desk-panel';
import { TagChips } from '@/components/journal/tags';
import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, SearchIcon, SunIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/lib/format-date';

/**
 * Search (plan §3.11): type to search everything you've written, narrow it down by type,
 * tag, mood, season or dates. Results are paper cards; click one to open that day. The
 * filters live in the URL, so the back button and reloads keep them.
 */

type Filters = Required<{ [K in keyof SearchInput]: Exclude<SearchInput[K], undefined> }>;

const MOODS = [
  { value: '', label: 'Any mood' },
  { value: '4-5', label: 'Bright days (4–5)' },
  { value: '2-3', label: 'In between (2–3)' },
  { value: '0-1', label: 'Hard days (0–1)' },
];

const field = 'px-field px-2 py-1 font-display text-sm';

function complete(f: SearchInput): Filters {
  return {
    q: f.q ?? '',
    type: f.type ?? null,
    tag: f.tag ?? null,
    moodMin: f.moodMin ?? null,
    moodMax: f.moodMax ?? null,
    from: f.from ?? null,
    to: f.to ?? null,
    season: f.season ?? null,
  };
}

function toUrl(f: Filters): string {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set('q', f.q.trim());
  if (f.type) params.set('type', f.type);
  if (f.tag) params.set('tag', f.tag);
  if (f.moodMin !== null) params.set('moodMin', String(f.moodMin));
  if (f.moodMax !== null) params.set('moodMax', String(f.moodMax));
  if (f.season) params.set('season', f.season);
  if (f.from) params.set('from', f.from);
  if (f.to) params.set('to', f.to);
  const query = params.toString();
  return query ? `/search?${query}` : '/search';
}

export function SearchView({
  filters: initial,
  view,
  tags,
  today,
}: {
  filters: SearchInput;
  view: SearchData;
  tags: TagCount[];
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [f, setF] = useState<Filters>(() => complete(initial));
  const typing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The URL changed from outside the form (a tag chip, back/forward): follow it.
  const fromUrl = toUrl(complete(initial));
  const [seenUrl, setSeenUrl] = useState(fromUrl);
  const [requestedUrl, setRequestedUrl] = useState(fromUrl);
  if (fromUrl !== seenUrl) {
    setSeenUrl(fromUrl);
    if (fromUrl !== requestedUrl) {
      setF(complete(initial));
      setRequestedUrl(fromUrl);
    }
  }

  const apply = (next: Filters, delay = 0) => {
    setF(next);
    setRequestedUrl(toUrl(next));
    clearTimeout(typing.current);
    typing.current = setTimeout(
      () => startTransition(() => router.replace(toUrl(next), { scroll: false })),
      delay,
    );
  };
  useEffect(() => () => clearTimeout(typing.current), []);

  const mood =
    f.moodMin === null && f.moodMax === null ? '' : `${f.moodMin ?? 0}-${f.moodMax ?? 5}`;
  const anyFilter = Boolean(f.type || f.tag || mood || f.season || f.from || f.to);

  const toolbar = (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-2">
      <label className="px-field flex items-center gap-2 px-2 py-1">
        <SearchIcon className="text-ink-soft" />
        <span className="sr-only">Search your journal</span>
        <input
          type="search"
          value={f.q}
          autoFocus
          onChange={(e) => apply({ ...f, q: e.target.value }, 250)}
          placeholder="Search everything you’ve written…"
          className="min-w-0 flex-1 bg-transparent font-hand text-2xl outline-none placeholder:text-ink-soft/60"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Entry type" className="flex gap-1">
          {(
            [
              [null, 'All'],
              ['gratitude', 'Gratitude'],
              ['reframe', 'Reframes'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={f.type === value}
              data-sound="tick"
              onClick={() => apply({ ...f, type: value })}
              className="px-frame px-frame-sm px-btn m-1 px-2 py-0.5 font-display text-xs font-bold aria-checked:bg-sunshine"
            >
              {label}
            </button>
          ))}
        </div>
        <select
          aria-label="Tag"
          value={f.tag ?? ''}
          onChange={(e) => apply({ ...f, tag: e.target.value || null })}
          className={field}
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
          value={mood}
          onChange={(e) => {
            const [min, max] = e.target.value
              ? e.target.value.split('-').map(Number)
              : [null, null];
            apply({ ...f, moodMin: min ?? null, moodMax: max ?? null });
          }}
          className={field}
        >
          {MOODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Season"
          value={f.season ?? ''}
          onChange={(e) => apply({ ...f, season: (e.target.value || null) as Filters['season'] })}
          className={field}
        >
          <option value="">Any season</option>
          <option value="winter">Winter</option>
          <option value="spring">Spring</option>
          <option value="summer">Summer</option>
          <option value="autumn">Autumn</option>
        </select>
        <label className="flex items-center gap-1 font-display text-xs font-bold text-ink-soft">
          From
          <input
            type="date"
            value={f.from ?? ''}
            max={today}
            onChange={(e) => apply({ ...f, from: e.target.value || null })}
            className={field}
          />
        </label>
        <label className="flex items-center gap-1 font-display text-xs font-bold text-ink-soft">
          to
          <input
            type="date"
            value={f.to ?? ''}
            max={today}
            onChange={(e) => apply({ ...f, to: e.target.value || null })}
            className={field}
          />
        </label>
        {anyFilter ? (
          <button
            type="button"
            data-sound="tick"
            onClick={() =>
              apply({
                ...f,
                type: null,
                tag: null,
                moodMin: null,
                moodMax: null,
                season: null,
                from: null,
                to: null,
              })
            }
            className="px-1 font-display text-xs font-bold text-meadow hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>
    </form>
  );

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
      toolbar={toolbar}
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
                <ResultCard result={r} today={today} />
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

function ResultCard({ result, today }: { result: SearchResult; today: string }) {
  return (
    <article className="px-frame px-frame-sm relative m-1 flex h-full flex-col gap-1.5 bg-paper px-3 pt-2 pb-2">
      <div className="flex items-center gap-2">
        {result.type === 'gratitude' ? <SunIcon scale={1} /> : <CloudToSunIcon scale={1} />}
        <Link
          href={`/journal/${result.date}`}
          data-sound="tick"
          className="font-display text-sm font-bold text-ink after:absolute after:inset-0 hover:underline"
        >
          {formatShortDate(result.date, today)}
        </Link>
        <span className="text-xs font-bold tracking-[0.08em] text-ink-soft uppercase">
          {result.type === 'gratitude' ? 'Gratitude' : 'Reframe'}
        </span>
        {result.mood !== null ? (
          <span className="ml-auto">
            <FlowerRow value={result.mood} size={14} />
          </span>
        ) : null}
      </div>
      <p className="font-hand text-xl leading-tight">
        <Highlighted text={result.snippet} />
      </p>
      {/* Above the card-wide link, so the tag chips stay clickable. */}
      <TagChips tags={result.tags} className="relative z-10" />
    </article>
  );
}

/** Renders «matched» words highlighted (the server marks them in plain text). */
function Highlighted({ text }: { text: string }) {
  const parts = text.split(
    new RegExp(`(${HIGHLIGHT_START}[^${HIGHLIGHT_STOP}]*${HIGHLIGHT_STOP})`),
  );
  return parts.map((part, i) =>
    part.startsWith(HIGHLIGHT_START) && part.endsWith(HIGHLIGHT_STOP) ? (
      <mark key={i} className="bg-[#fde68a] px-0.5 text-ink">
        {part.slice(1, -1)}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}
