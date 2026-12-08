import type { InsightsView as InsightsData, TrapInsight } from '@journey/backend/shared';
import Link from 'next/link';

import { DeskPanel } from '@/components/desk/desk-panel';
import { ChartIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/lib/format-date';

/**
 * Thinking-trap insights (plan §3.10): the traps you notice most (a pixel bar chart), what's
 * changing, a gentle explanation of each with an example, and your own best reframes for
 * each — a personal reference written by you.
 */
export function InsightsView({ insights }: { insights: InsightsData }) {
  const max = Math.max(1, ...insights.noticed.map((t) => t.count));
  return (
    <DeskPanel
      title="Insights"
      subtitle={
        insights.reframes === 0
          ? 'Thinking traps, gently'
          : `${insights.completeReframes} of ${insights.reframes} reframes finished${
              insights.averageLift !== null
                ? ` · mood ${insights.averageLift >= 0 ? '+' : ''}${insights.averageLift} on average`
                : ''
            }`
      }
      icon={<ChartIcon scale={3} className="text-cream" />}
      backHref={`/journal/${insights.today}`}
      tone="plum"
    >
      {insights.noticed.length === 0 ? (
        <p className="mt-4 font-hand text-2xl leading-snug text-ink-soft">
          No thinking traps noted yet. When you reframe a hard moment, tick the traps you notice (or
          let Journey suggest some), and they’ll gather here.
        </p>
      ) : (
        <>
          {insights.trends.length > 0 ? (
            <ul aria-label="What’s changing" className="mb-4 flex flex-col gap-1">
              {insights.trends.map((t) => (
                <li key={t} className="bg-leaf-shadow px-3 py-1.5 font-hand text-xl text-[#2e5e2a]">
                  {t}
                </li>
              ))}
            </ul>
          ) : null}

          <section aria-labelledby="traps-chart">
            <h2 id="traps-chart" className="font-display text-lg font-bold">
              The traps you notice most
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {insights.noticed.map((t) => (
                <li key={t.id} className="grid grid-cols-[200px_1fr_2.5rem] items-center gap-3">
                  <a
                    href={`#trap-${t.id}`}
                    className="truncate font-display text-sm font-bold hover:underline"
                  >
                    {t.name}
                  </a>
                  {/* A stepped pixel bar: one block per time. */}
                  <span
                    aria-hidden="true"
                    className="h-4 bg-[repeating-linear-gradient(90deg,#a888ba_0_10px,#7a5a8c_10px_12px)] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)]"
                    style={{ width: `${Math.max(6, (t.count / max) * 100)}%` }}
                  />
                  <span className="font-display text-sm font-bold text-ink-soft">{t.count}×</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-6 flex flex-col gap-4">
            {insights.noticed.map((t) => (
              <TrapCard key={t.id} trap={t} today={insights.today} />
            ))}
          </div>
        </>
      )}

      {insights.others.length > 0 ? (
        <details className="mt-6">
          <summary className="cursor-pointer font-display text-base font-bold" data-sound="tick">
            {insights.noticed.length > 0
              ? 'Other thinking traps to know'
              : 'Thinking traps to know'}
          </summary>
          <ul className="mt-2 grid gap-2 md:grid-cols-2">
            {insights.others.map((t) => (
              <li key={t.id} className="bg-paper px-3 py-2">
                <p className="font-display text-sm font-bold">{t.name}</p>
                <p className="font-hand text-lg leading-tight text-ink-soft">{t.hint}</p>
                <p className="font-hand text-lg leading-tight text-ink-soft italic">{t.example}</p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </DeskPanel>
  );
}

function TrapCard({ trap, today }: { trap: TrapInsight; today: string }) {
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
                  {b.lift !== null ? ` · mood ${b.lift >= 0 ? '+' : ''}${b.lift}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
