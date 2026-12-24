'use client';

import { MAX_TEXT, type EntryView } from '@journey/backend/shared';

import { saveReframeAction } from '@/app/actions/journal';
import { FlowerRating } from '@/components/ui/flower-rating';
import { CloseIcon, CloudToSunIcon } from '@/components/ui/icons';
import { EYEBROW } from '@/components/ui/text-styles';
import { WoodenButton } from '@/components/ui/wooden-button';
import { useModalDialog } from '@/hooks/use-modal-dialog';

import { ReframeAssistant } from './ai/reframe-assistant';
import { EmotionPicker } from './emotion-picker';
import { TagInput } from './tags';
import { TrapPicker } from './trap-picker';
import { useEntryForm } from './use-entry-form';
import { useReframeDraft } from './use-reframe-draft';

const FIELD =
  'px-field w-full resize-none px-3 py-2 font-hand text-2xl leading-[24px] [field-sizing:content] placeholder:text-ink-soft/70';

export function ReframePanel({
  date,
  entry,
  onClose,
}: {
  date: string;
  entry?: EntryView;
  onClose: () => void;
}) {
  const dialogRef = useModalDialog();
  const { state, formAction, pending } = useEntryForm(
    saveReframeAction,
    entry ? { entryId: entry.id } : { date },
    onClose,
  );
  const saved = entry?.reframe;
  const {
    formRef,
    finalReframeRef,
    finalReframe,
    setFinalReframe,
    traps,
    readMoment,
    applySuggestion,
    addTraps,
    toggleTrap,
  } = useReframeDraft(saved);
  const titleId = `reframe-title-${entry?.id ?? 'new'}`;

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
          <span className={EYEBROW}>1 · What happened?</span>
          <textarea
            name="situation"
            required
            maxLength={MAX_TEXT}
            defaultValue={entry?.body ?? ''}
            placeholder="Just the facts, like a camera would see it…"
            aria-invalid={Boolean(state.fieldErrors?.situation)}
            className={`${FIELD} min-h-[70px]`}
          />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className={`mb-1.5 ${EYEBROW}`}>2 · How did you feel?</legend>
          <EmotionPicker defaultSelected={saved?.emotions ?? []} />
          <FlowerRating
            label="Mood right then"
            name="moodBefore"
            defaultValue={saved?.moodBefore ?? null}
            size={32}
          />
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className={EYEBROW}>3 · What went through your mind?</span>
          <textarea
            name="automaticThought"
            maxLength={MAX_TEXT}
            defaultValue={saved?.automaticThought ?? ''}
            placeholder="The thought that showed up, word for word…"
            className={`${FIELD} min-h-[60px]`}
          />
        </label>

        <ReframeAssistant
          saved={saved}
          readMoment={readMoment}
          onUseReframe={applySuggestion}
          onTrapsFound={addTraps}
        />

        <TrapPicker selected={traps} onToggle={toggleTrap} />

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold tracking-[0.12em] text-meadow uppercase">
            4 · A kinder, more balanced way to see it
          </span>
          <textarea
            ref={finalReframeRef}
            name="finalReframe"
            maxLength={MAX_TEXT}
            value={finalReframe}
            onChange={(e) => setFinalReframe(e.target.value)}
            placeholder="What would you tell a friend in this situation?"
            className={`${FIELD} min-h-[70px]`}
          />
          <span className="text-sm text-ink-soft">
            Not ready yet? Leave this empty and it saves as a draft.
          </span>
        </label>

        <FlowerRating
          label="5 · How do you feel now?"
          name="moodAfter"
          defaultValue={saved?.moodAfter ?? null}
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
