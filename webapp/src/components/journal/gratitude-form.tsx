'use client';

import { MAX_TEXT, type EntryView } from '@journey/backend/shared';
import { useActionState, useEffect, useMemo } from 'react';

import { saveGratitudeAction, type ActionState, type EntryTarget } from '@/app/actions/journal';
import { useSunshine } from '@/components/delight/sunshine-jar';
import { FlowerRating } from '@/components/ui/flower-rating';
import { WoodenButton } from '@/components/ui/wooden-button';

import { TagInput } from './tags';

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
  const sunshine = useSunshine();

  useEffect(() => {
    if (!state.ok) return;
    if (state.lowMood) sunshine?.offer();
    onDone();
  }, [state, onDone, sunshine]);

  return (
    <form
      action={formAction}
      className="px-frame px-frame-sm m-1 flex flex-col gap-3 bg-paper p-3 [--ink:#3f7d3a]"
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
          className="px-ruled [field-sizing:content] min-h-[84px] w-full resize-none bg-transparent font-hand text-2xl leading-[28px] outline-none placeholder:text-ink-soft/70"
        />
      </label>
      <FlowerRating
        label="How did this feel?"
        name="moodRating"
        defaultValue={entry?.moodRating ?? null}
        size={27}
      />
      <TagInput defaultValue={entry?.tags ?? []} />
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
          className="cursor-pointer px-3 py-1 font-bold text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
