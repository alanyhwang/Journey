import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { searchUrl, type SearchFilters } from '@/lib/search-filters';

const TYPING_PAUSE_MS = 250;

export function useSearchFilters(filtersInUrl: SearchFilters) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useState(filtersInUrl);
  const debounce = useDebouncedCallback();

  const url = searchUrl(filtersInUrl);
  const [seenUrl, setSeenUrl] = useState(url);
  const [requestedUrl, setRequestedUrl] = useState(url);
  if (url !== seenUrl) {
    setSeenUrl(url);
    if (url !== requestedUrl) {
      setFilters(filtersInUrl);
      setRequestedUrl(url);
    }
  }

  const search = (next: SearchFilters, delayMs: number) => {
    const nextUrl = searchUrl(next);
    setFilters(next);
    setRequestedUrl(nextUrl);
    debounce(() => startTransition(() => router.replace(nextUrl, { scroll: false })), delayMs);
  };

  return {
    filters,
    pending,
    changeQuery: (q: string) => search({ ...filters, q }, TYPING_PAUSE_MS),
    changeFilters: (patch: Partial<SearchFilters>) => search({ ...filters, ...patch }, 0),
  };
}
