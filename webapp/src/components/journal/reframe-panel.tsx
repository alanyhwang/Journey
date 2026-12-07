'use client';

import { EMOTIONS, MAX_TEXT, type EntryView } from '@journey/backend/shared';
import { useActionState, useEffect, useMemo, useRef } from 'react';

import { saveReframeAction, type ActionState } from '@/app/journal/actions';
import { FlowerRating } from '@/components/ui/flower-rating';
import { CloseIcon, CloudToSunIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

const initial: ActionState = { ok: false };

const field =
  'w-full resize-none rounded-lg border-2 border-[#cdbd9c] bg-page px-3 py-2 font-hand text-xl leading-snug outline-none [field-sizing:content] focus:border-meadow placeholder:text-ink-soft/70';

/**
 * Pop-out reframing panel (plan §5.1–5.2). Phase 1: a guided form without AI —
 * situation → feelings → thought → reframe → how it feels now. Phase 5 adds the AI steps.
 */
export function ReframePanel({
  open,
  onClose,
  date,
  entry,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  entry?: EntryView;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const entryId = entry?.id;
  const action = useMemo(
    () => saveReframeAction.bind(null, entryId ? { entryId } : { date }),
    [date, entryId],
  );
  const [state, formAction, pending] = useActionState(action, initial);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  const r = entry?.reframe;
  const titleId = `reframe-title-${entryId ?? 'new'}`;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={titleId}
      className="paper-dialog m-auto max-h-[90dvh] w-[min(760px,92vw)] rounded-hand border-2 border-ink bg-paper bg-grain p-0 text-ink shadow-[6px_8px_0_rgb(74_53_39/0.18)]"
    >
      <form action={formAction} className="flex flex-col gap-5 px-8 pt-6 pb-7">
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <CloudToSunIcon />
            <h2 id={titleId} className="font-display text-4xl font-bold">
              {entry ? 'Your reframe' : 'Reframe a hard moment'}
            </h2>
          </div>
          <button
            data-sound="tick"
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
          >
            <CloseIcon />
          </button>
        </header>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-extrabold tracking-[0.12em] text-ink-soft uppercase">
            1 · What happened?
          </span>
          <textarea
            name="situation"
            required
            maxLength={MAX_TEXT}
            defaultValue={entry?.body ?? ''}
            placeholder="Just the facts, like a camera would see it…"
            aria-invalid={Boolean(state.fieldErrors?.situation)}
            className={`${field} min-h-[70px]`}
          />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-xs font-extrabold tracking-[0.12em] text-ink-soft uppercase">
            2 · How did you feel?
          </legend>
          <div className="flex flex-wrap gap-2">
            {EMOTIONS.map((emotion) => (
              <label
                data-sound="tick"
                key={emotion}
                className="cursor-pointer rounded-full border-2 border-[#cdbd9c] bg-page px-3 py-1 font-bold capitalize transition-colors select-none has-checked:border-[#6fa0c8] has-checked:bg-[#e4ebf2] has-checked:text-[#3d5269] has-focus-visible:outline-3 has-focus-visible:outline-meadow"
              >
                <input
                  type="checkbox"
                  name="emotions"
                  value={emotion}
                  defaultChecked={r?.emotions.includes(emotion)}
                  className="sr-only"
                />
                {emotion}
              </label>
            ))}
          </div>
          <FlowerRating
            label="Mood right then"
            name="moodBefore"
            defaultValue={r?.moodBefore ?? null}
            size={32}
          />
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-extrabold tracking-[0.12em] text-ink-soft uppercase">
            3 · What went through your mind?
          </span>
          <textarea
            name="automaticThought"
            maxLength={MAX_TEXT}
            defaultValue={r?.automaticThought ?? ''}
            placeholder="The thought that showed up, word for word…"
            className={`${field} min-h-[60px]`}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-extrabold tracking-[0.12em] text-meadow uppercase">
            4 · A kinder, more balanced way to see it
          </span>
          <textarea
            name="finalReframe"
            maxLength={MAX_TEXT}
            defaultValue={r?.finalReframe ?? ''}
            placeholder="What would you tell a friend in this situation?"
            className={`${field} min-h-[70px]`}
          />
          <span className="text-sm text-ink-soft">
            Not ready yet? Leave this empty and it saves as a draft.
          </span>
        </label>

        <FlowerRating
          label="5 · How do you feel now?"
          name="moodAfter"
          defaultValue={r?.moodAfter ?? null}
          size={32}
        />

        {state.error ? (
          <p role="alert" className="font-bold text-[#a3402c]">
            {state.error}
          </p>
        ) : null}

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#e3d6bc] pt-4">
          <div className="flex items-center gap-3">
            <WoodenButton type="submit" size="md" disabled={pending}>
              {pending ? 'Saving…' : 'Save reframe'}
            </WoodenButton>
            <button
              data-sound="tick"
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full px-3 py-1 font-bold text-ink-soft hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <p className="max-w-[300px] text-xs text-ink-soft">
            Journey is a self-reflection tool, not a substitute for professional help.
          </p>
        </footer>
      </form>
    </dialog>
  );
}
