import type { SunshineNote } from '@journey/backend/shared';
import Link from 'next/link';

import { FlowerRow } from '@/components/ui/felt-flower';
import { formatLongDate } from '@/lib/format-date';

import { useModalDialog } from './use-modal-dialog';

export type JarContents =
  | { status: 'note'; note: SunshineNote }
  | { status: 'empty' }
  | { status: 'error'; message: string };

const contentsKey = (contents: JarContents) =>
  contents.status === 'note' ? contents.note.entryId : contents.status;

export function SunshineNoteDialog({
  contents,
  today,
  pending,
  onAnother,
  onClose,
}: {
  contents: JarContents;
  today: string;
  pending: boolean;
  onAnother: () => void;
  onClose: () => void;
}) {
  const { dialogRef, close } = useModalDialog();
  const note = contents.status === 'note' ? contents.note : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sunshine-title"
      onClose={onClose}
      className="paper-dialog pointer-events-auto m-auto w-[min(480px,92vw)] bg-transparent p-0 text-ink backdrop:bg-[rgb(58_42_30/0.35)]"
    >
      <div
        key={contentsKey(contents)}
        className="note-unfold px-frame px-ruled m-2 bg-paper px-6 pt-5 pb-4"
      >
        <h2 id="sunshine-title" className="font-display text-lg font-bold text-meadow">
          {note ? 'A note from your past self' : 'The sunshine jar'}
        </h2>
        {contents.status === 'error' ? (
          <p role="alert" className="mt-3 font-hand text-2xl">
            {contents.message}
          </p>
        ) : null}
        {contents.status === 'empty' ? (
          <p className="mt-3 font-hand text-2xl leading-[28px]">
            The jar is still empty. Every gratitude you write (and every reframe you finish) adds a
            little sunshine for later.
          </p>
        ) : null}
        {note ? <PastNote note={note} today={today} /> : null}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {note ? (
            <>
              <Link
                href={`/journal/${note.date}`}
                data-sound="tick"
                onClick={close}
                className="px-2 py-1 font-display text-sm font-bold text-meadow hover:underline"
              >
                Open that day →
              </Link>
              <button
                type="button"
                disabled={pending}
                onClick={onAnother}
                className="px-frame px-frame-sm px-btn m-1 px-3 py-1 font-display text-sm font-bold"
              >
                {pending ? 'Opening…' : 'Another note'}
              </button>
            </>
          ) : null}
          <button
            type="button"
            data-sound="wood"
            onClick={close}
            className="px-frame px-frame-sm px-wood m-1 px-4 py-1 font-display text-sm font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

function PastNote({ note, today }: { note: SunshineNote; today: string }) {
  return (
    <>
      <p className="mt-1 font-display text-sm text-ink-soft">{formatLongDate(note.date, today)}</p>
      {note.type === 'gratitude' ? (
        <p className="mt-3 font-hand text-2xl leading-[28px] whitespace-pre-wrap">“{note.text}”</p>
      ) : (
        <div className="mt-3 flex flex-col gap-2 font-hand text-2xl leading-[28px]">
          <p className="whitespace-pre-wrap text-ink-soft">{note.text}</p>
          {note.reframe?.thought ? (
            <p className="whitespace-pre-wrap text-ink-soft line-through decoration-2">
              {note.reframe.thought}
            </p>
          ) : null}
          <p className="whitespace-pre-wrap">☀ {note.reframe?.reframe}</p>
        </div>
      )}
      {note.mood !== null ? (
        <div className="mt-2">
          <FlowerRow value={note.mood} />
        </div>
      ) : null}
    </>
  );
}
