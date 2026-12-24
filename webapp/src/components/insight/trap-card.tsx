import type { TrapInsight } from '@journey/backend/shared';
import Link from 'next/link';

import { formatShortDate } from '@/lib/format-date';
import { signed } from '@/lib/signed';

export function TrapCard({ trap, today }: { trap: TrapInsight; today: string }) {
  return (
    <article
      id={`trap-${trap.id}`}
      aria-labelledby={`trap-title-${trap.id}`}
      className="px-frame px-frame-sm m-1 scroll-mt-4 bg-paper px-4 py-3"
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 id={`trap-title-${trap.id}`} className="font-display text-lg font-bold">
          {trap.name}
        </h3>
        <span className="text-xs font-bold tracking-[0.1em] text-ink-soft uppercase">
          {trap.count}× · {trap.recent} in the last 3 months
        </span>
      </header>
      <p className="font-hand text-xl leading-tight">{trap.hint}</p>
      <p className="font-hand text-xl leading-tight text-ink-soft italic">
        For example: {trap.example}
      </p>
      {trap.best.length > 0 ? (
        <div className="mt-2">
          <p className="text-xs font-bold tracking-[0.1em] text-meadow uppercase">
            Your own kinder thoughts
          </p>
          <ul className="mt-1 flex flex-col gap-1.5">
            {trap.best.map((b) => (
              <li key={b.entryId} className="border-l-4 border-leaf pl-2">
                {b.thought ? (
                  <p className="font-hand text-lg leading-tight text-ink-soft line-through decoration-1">
                    {b.thought}
                  </p>
                ) : null}
                <p className="font-hand text-xl leading-tight">☀ {b.reframe}</p>
                <p className="text-xs font-bold text-ink-soft">
                  <Link href={`/journal/${b.date}`} data-sound="tick" className="hover:underline">
                    {formatShortDate(b.date, today)}
                  </Link>
                  {b.lift !== null ? ` · mood ${signed(b.lift)}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
