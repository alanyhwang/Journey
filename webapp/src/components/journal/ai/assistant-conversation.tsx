import { WoodenButton } from '@/components/ui/wooden-button';
import { EYEBROW } from '@/components/ui/text-styles';

import type { AssistantPhase, AssistantState } from './assistant-state';
import { SuggestionList } from './suggestion-list';

const SUGGEST_LABELS: Partial<Record<AssistantPhase, string>> = {
  suggesting: 'Finding kinder thoughts…',
  suggested: 'Suggest again',
  fallback: 'Suggest again',
  reflected: 'Suggest kinder thoughts',
};

export function AssistantConversation({
  state,
  onReflect,
  onSuggest,
  onAnswerChange,
  onUseReframe,
}: {
  state: AssistantState;
  onReflect: () => void;
  onSuggest: () => void;
  onAnswerChange: (answer: string) => void;
  onUseReframe: (text: string) => void;
}) {
  const { phase, reflection } = state;
  const reflecting = phase === 'reflecting';
  const busy = reflecting || phase === 'suggesting';

  return (
    <div className="flex flex-col gap-3">
      {phase === 'idle' ? (
        <p className="font-hand text-[22px] leading-[22px] text-ink-soft">
          Stuck on step 4? Journey can reflect with you, or suggest a few kinder thoughts.
        </p>
      ) : null}

      {reflection || reflecting ? (
        <div
          aria-live="polite"
          aria-busy={reflecting}
          data-testid="ai-reflection"
          className="bg-paper px-4 py-2 font-hand text-[22px] leading-[24px] whitespace-pre-wrap"
        >
          {reflection || 'Journey is thinking…'}
        </div>
      ) : null}

      {phase === 'reflected' || (reflection && !reflecting) ? (
        <label className="flex flex-col gap-1">
          <span className={EYEBROW}>Your thoughts on Journey’s questions (optional)</span>
          <textarea
            value={state.answer}
            onChange={(e) => onAnswerChange(e.target.value)}
            maxLength={2000}
            placeholder="Whatever comes to mind…"
            className="px-field [field-sizing:content] min-h-[52px] w-full resize-none px-3 py-1.5 font-hand text-2xl leading-[24px] placeholder:text-ink-soft/70"
          />
        </label>
      ) : null}

      {phase === 'suggested' ? (
        <SuggestionList
          traps={state.traps}
          suggestions={state.suggestions}
          onUseReframe={onUseReframe}
        />
      ) : null}

      {phase === 'fallback' ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs text-ink-soft">
            Journey’s reply didn’t come back as separate suggestions, so here it is as written. Pick
            what helps and put it in your own words below.
          </p>
          <div
            data-testid="ai-fallback"
            className="bg-paper px-4 py-2 font-hand text-[22px] leading-[24px] whitespace-pre-wrap"
          >
            {state.fallback}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {phase === 'idle' || reflecting ? (
          <WoodenButton size="sm" disabled={busy} onClick={onReflect}>
            {reflecting ? 'Reflecting…' : 'Reflect with Journey'}
          </WoodenButton>
        ) : null}
        <button
          type="button"
          data-sound="tick"
          disabled={busy}
          onClick={onSuggest}
          className={
            phase === 'reflected'
              ? 'px-frame px-wood m-1 h-9 px-3 font-display text-base font-bold'
              : 'px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold'
          }
        >
          {SUGGEST_LABELS[phase] ?? 'Just suggest kinder thoughts'}
        </button>
      </div>
    </div>
  );
}
