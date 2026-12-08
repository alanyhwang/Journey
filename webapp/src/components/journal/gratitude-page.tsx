'use client';

import type { EntryView } from '@journey/backend/shared';
import { useCallback, useMemo, useState } from 'react';

import { FlowerRow } from '@/components/ui/felt-flower';
import { PencilIcon, PlusIcon, SunIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { DeleteControl } from './delete-control';
import { GratitudeForm } from './gratitude-form';
import { JournalPage } from './journal-page';
import { TagChips } from './tags';

/** Left page of the spread: gratitude entries (plan §3.4). */
export function GratitudePage({
  date,
  entries,
  emptyMessage,
}: {
  date: string;
  entries: EntryView[];
  emptyMessage: string;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const stopAdding = useCallback(() => setAdding(false), []);
  const stopEditing = useCallback(() => setEditingId(null), []);
  const newTarget = useMemo(() => ({ date }), [date]);

  return (
    <JournalPage
      side="left"
      title="Gratitude"
      icon={<SunIcon />}
      action={
        <WoodenButton
          shape="round"
          size="sm"
          aria-label="Add gratitude"
          onClick={() => setAdding(true)}
        >
          <PlusIcon />
        </WoodenButton>
      }
    >
      {entries.length === 0 && !adding ? (
        <p className="mt-6 text-center font-hand text-2xl leading-snug text-ink-soft">
          {emptyMessage}
        </p>
      ) : null}

      <ol className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            {editingId === entry.id ? (
              <GratitudeForm target={{ entryId: entry.id }} entry={entry} onDone={stopEditing} />
            ) : (
              <article className="group px-frame px-frame-sm relative m-1 bg-paper px-4 pt-2 pb-1.5">
                <p className="px-ruled font-hand text-2xl leading-[28px] whitespace-pre-wrap">
                  {entry.body}
                </p>
                <div className="mt-1 flex min-h-9 items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <FlowerRow value={entry.moodRating} />
                    <TagChips tags={entry.tags} />
                  </div>
                  <div className="ml-auto flex items-center gap-1 opacity-70 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button
                      data-sound="tick"
                      type="button"
                      aria-label="Edit gratitude"
                      onClick={() => setEditingId(entry.id)}
                      className="cursor-pointer p-1.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
                    >
                      <PencilIcon />
                    </button>
                    <DeleteControl entryId={entry.id} what="Gratitude" />
                  </div>
                </div>
              </article>
            )}
          </li>
        ))}
      </ol>

      {adding ? (
        <div className="mt-4">
          <GratitudeForm target={newTarget} onDone={stopAdding} />
        </div>
      ) : null}
    </JournalPage>
  );
}
