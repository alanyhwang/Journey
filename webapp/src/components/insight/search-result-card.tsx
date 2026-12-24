import { HIGHLIGHT_START, HIGHLIGHT_STOP, type SearchResult } from '@journey/backend/shared';
import Link from 'next/link';

import { TagChips } from '@/components/journal/tags';
import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, SunIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/lib/format-date';

export function SearchResultCard({ result, today }: { result: SearchResult; today: string }) {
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
      <TagChips tags={result.tags} className="relative z-10" />
    </article>
  );
}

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
