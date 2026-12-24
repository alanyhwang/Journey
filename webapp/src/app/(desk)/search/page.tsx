import { getCurrentUser, listTags, searchEntries, todayIn } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { SearchView } from '@/components/insight/search-view';
import { filtersFromParams } from '@/lib/search-filters';
import type { SearchParams } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Search · Journey' };

type Props = { searchParams: Promise<SearchParams> };

export default async function SearchPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const user = await getCurrentUser();

  const filters = filtersFromParams(params);
  const [view, tags] = await Promise.all([
    searchEntries(user, filters).catch(() => searchEntries(user, { q: filters.q })),
    listTags(user),
  ]);
  return <SearchView filters={filters} view={view} tags={tags} today={todayIn(user.timezone)} />;
}
