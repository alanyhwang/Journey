'use client';

import { EMOTIONS, MAX_TEXT, THINKING_TRAPS, type EntryView } from '@journey/backend/shared';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';

import { saveReframeAction, type ActionState } from '@/app/actions/journal';
import { useSunshine } from '@/components/delight/sunshine-jar';
import { FlowerRating } from '@/components/ui/flower-rating';
import { CloseIcon, CloudToSunIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { ReframeAssistant } from './ai/reframe-assistant';
import { TagInput } from './tags';

const initial: ActionState = { ok: false };

const field =
  'px-field w-full resize-none px-3 py-2 font-hand text-2xl leading-[24px] [field-sizing:content] placeholder:text-ink-soft/70';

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

  const sunshine = useSunshine();
  useEffect(() => {
    if (!state.ok) return;
    if (state.lowMood) sunshine?.offer();
    onClose();
  }, [state, onClose, sunshine]);

  const r = entry?.reframe;
  const formRef = useRef<HTMLFormElement>(null);
  // Controlled so a suggestion from Journey can be dropped in (then edited freely).
  const [finalReframe, setFinalReframe] = useState(r?.finalReframe ?? '');
  const finalRef = useRef<HTMLTextAreaElement>(null);
  const [traps, setTraps] = useState<string[]>(r?.thinkingTraps ?? []);
  const titleId = `reframe-title-${entryId ?? 'new'}`;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={titleId}
      className="paper-dialog px-frame m-auto max-h-[90dvh] w-[min(760px,92vw)] bg-paper p-0 text-ink"
    >
      <form
        ref={formRef}
        action={formAction}
        className="wood-scroll flex max-h-[90dvh] flex-col gap-5 px-8 pt-6 pb-7"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <CloudToSunIcon />
            <h2 id={titleId} className="font-display text-3xl font-bold">
              {entry ? 'Your reframe' : 'Reframe a hard moment'}
            </h2>
          </div>
          <button
            data-sound="tick"
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="cursor-pointer p-1.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
          >
            <CloseIcon />
          </button>
        </header>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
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
          <legend className="mb-1.5 text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
            2 · How did you feel?
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONS.map((emotion) => (
              <label
                data-sound="tick"
                key={emotion}
                className="px-frame px-frame-sm px-flat m-1 cursor-pointer bg-page px-3 py-0.5 font-bold capitalize select-none hover:bg-[#fff2cf] has-checked:bg-[#cfe0ef] has-checked:text-[#2f4a66] has-checked:[--ink:#3d6e9e] has-focus-visible:outline-3 has-focus-visible:outline-meadow"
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
          <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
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

        <ReframeAssistant
          formRef={formRef}
          saved={r}
          onUseReframe={(text) => {
            setFinalReframe(text);
            finalRef.current?.focus();
          }}
          onTraps={(found) => setTraps((current) => [...new Set([...current, ...found])])}
        />

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
            Thinking traps you noticed <span className="font-normal normal-case">(optional)</span>
          </legend>
          <div className="flex flex-wrap gap-1">
            {THINKING_TRAPS.map((trap) => (
              <label
                data-sound="tick"
                key={trap.id}
                title={trap.hint}
                className="px-frame px-frame-sm px-flat m-1 cursor-pointer bg-page px-2 py-0.5 text-sm font-bold select-none hover:bg-[#fff2cf] has-checked:bg-[#efe3c8] has-focus-visible:outline-3 has-focus-visible:outline-meadow"
              >
                <input
                  type="checkbox"
                  name="thinkingTraps"
                  value={trap.id}
                  checked={traps.includes(trap.id)}
                  onChange={(e) =>
                    setTraps((current) =>
                      e.target.checked
                        ? [...current, trap.id]
                        : current.filter((t) => t !== trap.id),
                    )
                  }
                  className="sr-only"
                />
                {trap.name}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold tracking-[0.12em] text-meadow uppercase">
            4 · A kinder, more balanced way to see it
          </span>
          <textarea
            ref={finalRef}
            name="finalReframe"
            maxLength={MAX_TEXT}
            value={finalReframe}
            onChange={(e) => setFinalReframe(e.target.value)}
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

        <TagInput defaultValue={entry?.tags ?? []} />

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
              className="cursor-pointer px-3 py-1 font-bold text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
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
