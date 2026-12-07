'use client';

import { useState, useTransition } from 'react';

import { deleteEntryAction } from '@/app/actions/journal';
import { TrashIcon } from '@/components/ui/icons';

import { useUndo } from './undo-toast';

/** Trash icon → inline "Delete? Yes / No" → delete with an undo toast. */
export function DeleteControl({ entryId, what }: { entryId: string; what: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showUndo = useUndo();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteEntryAction(entryId);
      if (result.ok) {
        setConfirming(false);
        showUndo(result.snapshot, `${what} deleted.`);
      } else {
        setError(result.error);
      }
    });

  if (!confirming) {
    return (
      <button
        data-sound="tick"
        type="button"
        aria-label={`Delete ${what.toLowerCase()}`}
        onClick={() => setConfirming(true)}
        className="cursor-pointer p-1.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
      >
        <TrashIcon />
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2 text-sm font-bold">
      <span>{error ?? 'Delete?'}</span>
      <button
        data-sound="thup"
        type="button"
        onClick={remove}
        disabled={pending}
        className="px-frame px-frame-sm px-flat m-1 cursor-pointer bg-felt-rose px-3 py-0.5 text-ink hover:brightness-95 disabled:opacity-60"
      >
        {pending ? '…' : 'Yes'}
      </button>
      <button
        data-sound="tick"
        type="button"
        onClick={() => {
          setConfirming(false);
          setError(null);
        }}
        className="cursor-pointer px-2 py-0.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
      >
        No
      </button>
    </span>
  );
}
