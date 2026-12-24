import type { MonthRecap } from '@journey/backend/shared';
import Link from 'next/link';

import { TagChips } from '@/components/journal/tags';
import { signed } from '@/lib/signed';

import { RecapSummary } from './recap-summary';

export function MonthHighlights({ recap }: { recap: MonthRecap }) {
  return (
    <div className="flex flex-col gap-4">
      {recap.themes.length > 0 ? (
        <section>
          <Heading>Gratitude themes</Heading>
          <p className="font-hand text-2xl leading-tight">
            {recap.themes.map((t, i) => (
              <span key={t}>
                {i > 0 ? <span className="text-ink-soft"> · </span> : null}
                {t}
              </span>
            ))}
          </p>
        </section>
      ) : null}
      {recap.topTags.length > 0 ? (
        <section>
          <Heading>Top tags</Heading>
          <TagChips tags={recap.topTags.map((t) => t.name)} />
        </section>
      ) : null}
      {recap.reframeCount > 0 ? (
        <section>
          <Heading>Reframes</Heading>
          <p className="font-hand text-xl leading-tight">
            {recap.completeReframes} of {recap.reframeCount} finished
            {recap.averageLift !== null
              ? ` · mood lifted ${signed(recap.averageLift)} on average`
              : ''}
          </p>
          {recap.topTraps.length > 0 ? (
            <p className="mt-1 font-hand text-lg leading-tight text-ink-soft">
              Traps you noticed: {recap.topTraps.map((t) => `${t.name} (${t.count}×)`).join(', ')}{' '}
              <Link href="/insights" data-sound="tick" className="text-meadow hover:underline">
                insights →
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}
      <RecapSummary month={recap.month} summary={recap.summary} hasEntries={recap.entryCount > 0} />
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-1 text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">{children}</h3>
  );
}
