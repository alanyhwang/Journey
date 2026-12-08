'use client';

import { thinkingTrap, type EntryView } from '@journey/backend/shared';
import { useCallback, useState } from 'react';

import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, PlusIcon, SparkleIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { DeleteControl } from './delete-control';
import { JournalPage } from './journal-page';
import { ReframePanel } from './reframe-panel';
import { TagChips } from './tags';

/** Right page of the spread: reframe cards (raincloud → sunshine), opened in a pop-out panel. */
export function ReframePage({ date, entries }: { date: string; entries: EntryView[] }) {
  // null = closed, 'new' = creating, otherwise the id being edited.
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  const editing = entries.find((e) => e.id === openId);

  return (
    <JournalPage
      side="right"
      title="Reframes"
      icon={<CloudToSunIcon className="-ml-1" />}
      action={
        <WoodenButton
          shape="round"
          size="sm"
          aria-label="Add reframe"
          onClick={() => setOpenId('new')}
        >
          <PlusIcon />
        </WoodenButton>
      }
    >
      {entries.length === 0 ? (
        <p className="mt-6 text-center font-hand text-2xl leading-snug text-ink-soft">
          Something weighing on you? Write it here and look at it from a kinder angle.
        </p>
      ) : null}

      <ol className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <ReframeCard entry={entry} onOpen={() => setOpenId(entry.id)} />
          </li>
        ))}
      </ol>

      {/* Keyed so each open starts from that entry's saved values. */}
      {openId ? (
        <ReframePanel key={openId} open onClose={close} date={date} entry={editing} />
      ) : null}
    </JournalPage>
  );
}

function ReframeCard({ entry, onOpen }: { entry: EntryView; onOpen: () => void }) {
  const r = entry.reframe;
  const complete = r?.status === 'complete';
  const label = (text: string, green = false) => (
    <p
      className={`text-xs font-bold tracking-[0.1em] uppercase ${green ? 'text-meadow' : 'text-ink-soft'}`}
    >
      {text}
    </p>
  );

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
          {r?.aiProvider ? (
            <span
              className="ml-2 inline-flex items-center gap-1 text-meadow"
              title="Journey helped with this one"
            >
              <SparkleIcon scale={1} /> with Journey
            </span>
          ) : null}
        </span>
        <div>
          {label('Situation')}
          <p className="line-clamp-2 font-hand text-[22px] leading-[22px]">{entry.body}</p>
        </div>
        {r?.automaticThought ? (
          <div>
            {label('Thought')}
            <p className="line-clamp-2 font-hand text-[22px] leading-[22px]">
              {r.automaticThought}
            </p>
          </div>
        ) : null}
        {r?.finalReframe ? (
          <div>
            {label('Reframe', true)}
            <p className="line-clamp-3 font-hand text-[22px] leading-[22px]">{r.finalReframe}</p>
          </div>
        ) : null}
        {r && r.thinkingTraps.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.thinkingTraps.map((id) => (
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
        {r && r.emotions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.emotions.map((e) => (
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
          <MoodChange before={r?.moodBefore ?? null} after={r?.moodAfter ?? null} />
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
