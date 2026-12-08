import {
  getCurrentUser,
  listTags,
  searchEntries,
  todayIn,
  type SearchInput,
} from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { SearchView } from '@/components/insight/search-view';

export const metadata: Metadata = { title: 'Search · Journey' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const moodNumber = (v: string) => (/^[0-5]$/.test(v) ? Number(v) : null);

/** Search (plan §3.11) in the journal's place; the filters live in the URL. */
export default async function SearchPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const user = await getCurrentUser();

  const type = one(params.type);
  const season = one(params.season);
  const filters: SearchInput = {
    q: one(params.q).slice(0, 200),
    type: type === 'gratitude' || type === 'reframe' ? type : null,
    tag: one(params.tag) || null,
    moodMin: moodNumber(one(params.moodMin)),
    moodMax: moodNumber(one(params.moodMax)),
    from: one(params.from) || null,
    to: one(params.to) || null,
    season:
      season === 'winter' || season === 'spring' || season === 'summer' || season === 'autumn'
        ? season
        : null,
  };

  // A hand-edited URL with a bad value just searches without that filter.
  const [view, tags] = await Promise.all([
    searchEntries(user, filters).catch(() => searchEntries(user, { q: filters.q })),
    listTags(user),
  ]);
  return <SearchView filters={filters} view={view} tags={tags} today={todayIn(user.timezone)} />;
}
