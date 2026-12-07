'use client';

import { MAX_TEXT, type EntryView } from '@journey/backend/shared';
import { useActionState, useEffect, useMemo } from 'react';

import { saveGratitudeAction, type ActionState, type EntryTarget } from '@/app/journal/actions';
import { FlowerRating } from '@/components/ui/flower-rating';
import { WoodenButton } from '@/components/ui/wooden-button';

const initial: ActionState = { ok: false };

/** Add or edit a gratitude entry: text + optional felted-flower mood. */
export function GratitudeForm({
  target,
  entry,
  onDone,
}: {
  target: EntryTarget;
  entry?: EntryView;
  onDone: () => void;
}) {
  // Bind by primitive values so a re-created target object doesn't re-create the action.
  const entryId = 'entryId' in target ? target.entryId : null;
  const date = 'date' in target ? target.date : '';
  const action = useMemo(
    () => saveGratitudeAction.bind(null, entryId ? { entryId } : { date }),
    [entryId, date],
  );
  const [state, formAction, pending] = useActionState(action, initial);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-hand border-2 border-meadow/60 bg-page p-4 shadow-card"
    >
      <label className="flex flex-col gap-1">
        <span className="sr-only">What are you grateful for?</span>
        <textarea
          name="body"
          required
          maxLength={MAX_TEXT}
          defaultValue={entry?.body ?? ''}
          autoFocus
          placeholder="Something small that made you smile…"
          aria-invalid={Boolean(state.fieldErrors?.body)}
          className="[field-sizing:content] min-h-[90px] w-full resize-none bg-transparent bg-ruled font-hand text-xl leading-[30px] outline-none placeholder:text-ink-soft/70"
        />
      </label>
      <FlowerRating
        label="How did this feel?"
        name="moodRating"
        defaultValue={entry?.moodRating ?? null}
        size={34}
      />
      {state.error ? (
        <p role="alert" className="text-sm font-bold text-[#a3402c]">
          {state.error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <WoodenButton type="submit" size="sm" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </WoodenButton>
        <button
          data-sound="tick"
          type="button"
          onClick={onDone}
          className="cursor-pointer rounded-full px-3 py-1 font-bold text-ink-soft hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
