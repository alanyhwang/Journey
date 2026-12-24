'use client';

import type { EntryView } from '@journey/backend/shared';
import { useState } from 'react';

import { CloudToSunIcon, PlusIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { JournalPage } from './journal-page';
import { ReframeCard } from './reframe-card';
import { ReframePanel } from './reframe-panel';

export function ReframePage({ date, entries }: { date: string; entries: EntryView[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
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

      {openId ? (
        <ReframePanel key={openId} date={date} entry={editing} onClose={() => setOpenId(null)} />
      ) : null}
    </JournalPage>
  );
}
