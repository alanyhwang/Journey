'use client';

import { MAX_TEXT, type EntryView } from '@journey/backend/shared';

import { saveGratitudeAction, type EntryTarget } from '@/app/actions/journal';
import { FlowerRating } from '@/components/ui/flower-rating';
import { WoodenButton } from '@/components/ui/wooden-button';

import { TagInput } from './tags';
import { useEntryForm } from './use-entry-form';

export function GratitudeForm({
  target,
  entry,
  onDone,
}: {
  target: EntryTarget;
  entry?: EntryView;
  onDone: () => void;
}) {
  const { state, formAction, pending } = useEntryForm(saveGratitudeAction, target, onDone);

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
