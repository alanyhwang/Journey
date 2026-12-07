'use client';

import type { EntryView } from '@journey/backend/shared';
import { useCallback, useState } from 'react';

import { FlowerRow } from '@/components/ui/felt-flower';
import { CloudToSunIcon, PlusIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { DeleteControl } from './delete-control';
import { JournalPage } from './journal-page';
import { ReframePanel } from './reframe-panel';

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
          size="md"
          aria-label="Add reframe"
          onClick={() => setOpenId('new')}
        >
          <PlusIcon />
        </WoodenButton>
      }
    >
      {entries.length === 0 ? (
        <p className="mt-6 text-center font-hand text-xl text-ink-soft">
          Something weighing on you? Write it here and look at it from a kinder angle.
        </p>
      ) : null}

      <ol className="flex flex-col gap-4">
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <ReframeCard
              entry={entry}
              tilt={i % 2 ? '-rotate-[0.5deg]' : 'rotate-[0.7deg]'}
              onOpen={() => setOpenId(entry.id)}
            />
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

function ReframeCard({
  entry,
  tilt,
  onOpen,
}: {
  entry: EntryView;
  tilt: string;
  onOpen: () => void;
}) {
  const r = entry.reframe;
  const complete = r?.status === 'complete';
  const label = (text: string, green = false) => (
    <p
      className={`text-xs font-extrabold tracking-[0.1em] uppercase ${green ? 'text-meadow' : 'text-ink-soft'}`}
    >
      {text}
    </p>
  );

  return (
    <article
      className={`group relative rounded-md border-[1.5px] border-[#cdbd9c] bg-page bg-grain shadow-card ${tilt}`}
    >
      <button
        data-sound="tick"
        type="button"
        onClick={onOpen}
        aria-label={`Open reframe: ${entry.body.slice(0, 60)}`}
        className="flex w-full cursor-pointer flex-col gap-2 rounded-md px-5 pt-3 pb-10 text-left hover:bg-[#fffaf0]"
      >
        <span
          className={`self-start rounded-full px-3 py-0.5 text-xs font-extrabold tracking-[0.08em] uppercase ${
            complete ? 'bg-leaf-shadow text-[#2e5e2a]' : 'bg-[#f3e6cf] text-ink-soft'
          }`}
        >
          {complete ? 'Reframed' : 'Draft'}
        </span>
        <div>
          {label('Situation')}
          <p className="line-clamp-2 font-hand text-lg leading-snug">{entry.body}</p>
        </div>
        {r?.automaticThought ? (
          <div>
            {label('Thought')}
            <p className="line-clamp-2 font-hand text-lg leading-snug">{r.automaticThought}</p>
          </div>
        ) : null}
        {r?.finalReframe ? (
          <div>
            {label('Reframe', true)}
            <p className="line-clamp-3 font-hand text-lg leading-snug">{r.finalReframe}</p>
          </div>
        ) : null}
        {r && r.emotions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.emotions.map((e) => (
              <span
                key={e}
                className="rounded-full bg-[#e4ebf2] px-2.5 py-0.5 text-xs font-bold text-[#3d5269] capitalize"
              >
                {e}
              </span>
            ))}
          </div>
        ) : null}
      </button>
      <div className="absolute inset-x-5 bottom-2 flex items-center justify-between">
        <MoodChange before={r?.moodBefore ?? null} after={r?.moodAfter ?? null} />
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
