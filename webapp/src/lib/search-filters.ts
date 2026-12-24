import type { SearchInput } from '@journey/backend/shared';

import { firstParam, type SearchParams } from './search-params';
import { SEASONS } from './season';

export type SearchFilters = Required<{
  [K in keyof SearchInput]: Exclude<SearchInput[K], undefined>;
}>;

export const NO_FILTERS = {
  type: null,
  tag: null,
  moodMin: null,
  moodMax: null,
  from: null,
  to: null,
  season: null,
} satisfies Omit<SearchFilters, 'q'>;

const MAX_QUERY_LENGTH = 200;
const ENTRY_TYPES = ['gratitude', 'reframe'] as const;

const oneOf = <T extends string>(allowed: readonly T[], value: string): T | null =>
  allowed.find((option) => option === value) ?? null;
const moodNumber = (value: string) => (/^[0-5]$/.test(value) ? Number(value) : null);

export function filtersFromParams(params: SearchParams): SearchFilters {
  return {
    q: firstParam(params, 'q').slice(0, MAX_QUERY_LENGTH),
    type: oneOf(ENTRY_TYPES, firstParam(params, 'type')),
    tag: firstParam(params, 'tag') || null,
    moodMin: moodNumber(firstParam(params, 'moodMin')),
    moodMax: moodNumber(firstParam(params, 'moodMax')),
    from: firstParam(params, 'from') || null,
    to: firstParam(params, 'to') || null,
    season: oneOf(SEASONS, firstParam(params, 'season')),
  };
}

export function searchUrl(filters: SearchFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.type) params.set('type', filters.type);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.moodMin !== null) params.set('moodMin', String(filters.moodMin));
  if (filters.moodMax !== null) params.set('moodMax', String(filters.moodMax));
  if (filters.season) params.set('season', filters.season);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const query = params.toString();
  return query ? `/search?${query}` : '/search';
}

export function moodRangeOf({ moodMin, moodMax }: SearchFilters): string {
  return moodMin === null && moodMax === null ? '' : `${moodMin ?? 0}-${moodMax ?? 5}`;
}

export function moodRangeFilters(range: string): Pick<SearchFilters, 'moodMin' | 'moodMax'> {
  if (!range) return { moodMin: null, moodMax: null };
  const [min, max] = range.split('-').map(Number);
  return { moodMin: min ?? null, moodMax: max ?? null };
}

export function hasFilters(filters: SearchFilters): boolean {
  return Object.keys(NO_FILTERS).some((key) => filters[key as keyof typeof NO_FILTERS] !== null);
}
