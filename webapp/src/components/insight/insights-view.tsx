import type { InsightsView as InsightsData } from '@journey/backend/shared';

import { DeskPanel } from '@/components/desk/desk-panel';
import { ChartIcon } from '@/components/ui/icons';
import { signed } from '@/lib/signed';

import { TrapCard } from './trap-card';
import { TrapChart } from './trap-chart';

function subtitleFor({ reframes, completeReframes, averageLift }: InsightsData): string {
  if (reframes === 0) return 'Thinking traps, gently';
  const finished = `${completeReframes} of ${reframes} reframes finished`;
  return averageLift === null ? finished : `${finished} · mood ${signed(averageLift)} on average`;
}

export function InsightsView({ insights }: { insights: InsightsData }) {
  return (
    <DeskPanel
      title="Insights"
      subtitle={subtitleFor(insights)}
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

          <TrapChart traps={insights.noticed} />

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
