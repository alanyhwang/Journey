'use client';

import type { EntryView } from '@journey/backend/shared';
import { useState } from 'react';

import { PlusIcon, SunIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { GratitudeCard } from './gratitude-card';
import { GratitudeForm } from './gratitude-form';
import { JournalPage } from './journal-page';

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
              <GratitudeForm
                target={{ entryId: entry.id }}
                entry={entry}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <GratitudeCard entry={entry} onEdit={() => setEditingId(entry.id)} />
            )}
          </li>
        ))}
      </ol>

      {adding ? (
        <div className="mt-4">
          <GratitudeForm target={{ date }} onDone={() => setAdding(false)} />
        </div>
      ) : null}
    </JournalPage>
  );
}
