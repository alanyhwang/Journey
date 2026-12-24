import { thinkingTrap, type EntryView } from '@journey/backend/shared';

import { FlowerRow } from '@/components/ui/felt-flower';
import { SparkleIcon } from '@/components/ui/icons';

import { DeleteControl } from './delete-control';
import { TagChips } from './tags';

export function ReframeCard({ entry, onOpen }: { entry: EntryView; onOpen: () => void }) {
  const { reframe } = entry;
  const complete = reframe?.status === 'complete';

  return (
    <article className="group px-frame px-frame-sm relative m-1 bg-paper">
      <button
        data-sound="tick"
        type="button"
        onClick={onOpen}
        aria-label={`Open reframe: ${entry.body.slice(0, 60)}`}
        className="flex w-full cursor-pointer flex-col gap-2 px-4 pt-2.5 pb-10 text-left hover:bg-[#fffaf0]"
      >
        <span
          className={`self-start px-2 py-0.5 text-xs font-bold tracking-[0.08em] uppercase ${
            complete ? 'bg-leaf-shadow text-[#2e5e2a]' : 'bg-[#f3e6cf] text-ink-soft'
          }`}
        >
          {complete ? 'Reframed' : 'Draft'}
          {reframe?.aiProvider ? (
            <span
              className="ml-2 inline-flex items-center gap-1 text-meadow"
              title="Journey helped with this one"
            >
              <SparkleIcon scale={1} /> with Journey
            </span>
          ) : null}
        </span>
        <div>
          <CardLabel>Situation</CardLabel>
          <p className="line-clamp-2 font-hand text-[22px] leading-[22px]">{entry.body}</p>
        </div>
        {reframe?.automaticThought ? (
          <div>
            <CardLabel>Thought</CardLabel>
            <p className="line-clamp-2 font-hand text-[22px] leading-[22px]">
              {reframe.automaticThought}
            </p>
          </div>
        ) : null}
        {reframe?.finalReframe ? (
          <div>
            <CardLabel tone="text-meadow">Reframe</CardLabel>
            <p className="line-clamp-3 font-hand text-[22px] leading-[22px]">
              {reframe.finalReframe}
            </p>
          </div>
        ) : null}
        {reframe && reframe.thinkingTraps.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {reframe.thinkingTraps.map((id) => (
              <span
                key={id}
                title={thinkingTrap(id)?.hint}
                className="bg-[#efe3c8] px-2 py-0.5 text-xs font-bold text-ink"
              >
                {thinkingTrap(id)?.name ?? id}
              </span>
            ))}
          </div>
        ) : null}
        {reframe && reframe.emotions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {reframe.emotions.map((e) => (
              <span
                key={e}
                className="bg-[#e4ebf2] px-2 py-0.5 text-xs font-bold text-[#3d5269] capitalize"
              >
                {e}
              </span>
            ))}
          </div>
        ) : null}
      </button>
      <div className="absolute inset-x-4 bottom-1.5 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <MoodChange before={reframe?.moodBefore ?? null} after={reframe?.moodAfter ?? null} />
          <TagChips tags={entry.tags} />
        </div>
        <div className="ml-auto opacity-70 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <DeleteControl entryId={entry.id} what="Reframe" />
        </div>
      </div>
    </article>
  );
}

function MoodChange({ before, after }: { before: number | null; after: number | null }) {
  if (before === null && after === null) return null;
  if (before !== null && after !== null) {
    return (
      <span
        className="text-sm font-bold"
        aria-label={`Mood went from ${before} to ${after} flowers`}
      >
        Mood {before} → {after}
      </span>
    );
  }
  return <FlowerRow value={after ?? before} size={16} />;
}

function CardLabel({
  tone = 'text-ink-soft',
  children,
}: {
  tone?: 'text-ink-soft' | 'text-meadow';
  children: string;
}) {
  return <p className={`text-xs font-bold tracking-[0.1em] uppercase ${tone}`}>{children}</p>;
}
