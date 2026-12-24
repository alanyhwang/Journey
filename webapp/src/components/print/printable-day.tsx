import { thinkingTrap, type JournalExport } from '@journey/backend/shared';

import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, SunIcon } from '@/components/ui/icons';
import { formatLongDate } from '@/lib/format-date';

type Day = JournalExport['days'][number];

export function PrintableDay({ day, today }: { day: Day; today: string }) {
  const gratitude = day.entries.filter((e) => e.type === 'gratitude');
  const reframes = day.entries.filter((e) => e.type === 'reframe');
  return (
    <section className="print-day mb-6 border-t-2 border-dashed border-[#e3d6bc] pt-3">
      <h3 className="font-display text-xl font-bold">{formatLongDate(day.date, today)}</h3>
      {gratitude.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2">
          {gratitude.map((e) => (
            <li key={e.id} className="print-entry flex gap-3">
              <SunIcon className="mt-1.5 shrink-0" />
              <div>
                <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap">{e.body}</p>
                <Meta mood={e.moodRating} tags={e.tags} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {reframes.map((e) => (
        <div key={e.id} className="print-entry mt-3 flex gap-3">
          <CloudToSunIcon className="mt-1.5 shrink-0" />
          <div className="flex flex-col gap-0.5">
            <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap">{e.body}</p>
            {e.reframe?.automaticThought ? (
              <p className="font-hand text-xl leading-tight whitespace-pre-wrap text-ink-soft">
                Thought: {e.reframe.automaticThought}
              </p>
            ) : null}
            {e.reframe?.finalReframe ? (
              <p className="font-hand text-2xl leading-[26px] whitespace-pre-wrap text-meadow">
                ☀ {e.reframe.finalReframe}
              </p>
            ) : (
              <p className="font-hand text-xl text-ink-soft">(draft)</p>
            )}
            <p className="text-xs font-bold text-ink-soft">{reframeNotes(e.reframe)}</p>
            <Meta mood={null} tags={e.tags} />
          </div>
        </div>
      ))}
    </section>
  );
}

function reframeNotes(r: Day['entries'][number]['reframe']): string {
  if (!r) return '';
  return [
    r.moodBefore !== null && r.moodAfter !== null ? `Mood ${r.moodBefore} → ${r.moodAfter}` : null,
    r.thinkingTraps.length > 0
      ? r.thinkingTraps.map((t) => thinkingTrap(t)?.name ?? t).join(', ')
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function Meta({ mood, tags }: { mood: number | null; tags: string[] }) {
  if (mood === null && tags.length === 0) return null;
  return (
    <div className="mt-0.5 flex items-center gap-2">
      {mood !== null ? <FlowerRow value={mood} size={14} /> : null}
      {tags.length > 0 ? (
        <span className="font-display text-xs font-bold text-[#3e6b33]">
          {tags.map((t) => `#${t}`).join(' ')}
        </span>
      ) : null}
    </div>
  );
}
