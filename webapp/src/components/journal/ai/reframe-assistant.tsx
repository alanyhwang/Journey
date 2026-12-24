'use client';

import type { AiStatus, ReframeView } from '@journey/backend/shared';
import Link from 'next/link';

import { useAiStatus } from '@/components/providers/ai-status';
import { SparkleIcon } from '@/components/ui/icons';
import type { Moment } from '@/lib/reframe-moment';

import { AssistantConversation } from './assistant-conversation';
import { transcriptOf, type AssistantState } from './assistant-state';
import { ConsentPrompt } from './consent-prompt';
import { CrisisCard } from './crisis-card';
import { ProviderBadge } from './provider-badge';
import { useReframeAssistant } from './use-reframe-assistant';

export function ReframeAssistant({
  saved,
  readMoment,
  onUseReframe,
  onTrapsFound,
}: {
  saved?: ReframeView | null;
  readMoment: () => Moment;
  onUseReframe: (text: string) => void;
  onTrapsFound: (traps: string[]) => void;
}) {
  const status = useAiStatus();
  const { state, reflect, suggest, changeAnswer, continueAfterCrisis } = useReframeAssistant({
    saved,
    readMoment,
    onTrapsFound,
  });

  const switchedOff = status?.reasonCode === 'off';
  if (!status || (switchedOff && !state.usedProvider)) return null;

  const needsConsent = !status.ready && status.reasonCode === 'needs_consent';

  return (
    <section
      aria-label="Ask Journey"
      className="px-frame px-frame-sm px-flat m-1 flex flex-col gap-3 bg-[#eef6e8] p-4 [--ink:#3f7d3a]"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-meadow">
          <SparkleIcon />
          Ask Journey <span className="font-normal text-ink-soft">(optional)</span>
        </h3>
        <UsedProviderBadge status={status} used={state.usedProvider} />
      </header>
      {state.notice ? (
        <p role="status" className="text-sm font-bold text-[#a3402c]">
          {state.notice}
        </p>
      ) : null}

      {needsConsent && status.provider ? (
        <ConsentPrompt provider={status.provider} providerLabel={status.providerLabel} />
      ) : !status.ready ? (
        <p className="text-sm text-ink-soft">
          {status.reason}{' '}
          <Link href="/settings" className="font-bold text-meadow hover:underline">
            AI settings
          </Link>
        </p>
      ) : state.phase === 'crisis' && state.crisis ? (
        <CrisisCard resources={state.crisis.resources} onContinue={continueAfterCrisis} />
      ) : (
        <AssistantConversation
          state={state}
          onReflect={reflect}
          onSuggest={suggest}
          onAnswerChange={changeAnswer}
          onUseReframe={onUseReframe}
        />
      )}

      <AssistantFormValues state={state} />
    </section>
  );
}

function UsedProviderBadge({
  status,
  used,
}: {
  status: AiStatus;
  used: AssistantState['usedProvider'];
}) {
  if (!status.provider) return null;
  const usedAnother = used !== null && used.provider !== status.provider;
  return (
    <ProviderBadge
      provider={used?.provider ?? status.provider}
      model={used?.model ?? status.model}
      isLocal={usedAnother ? used.provider === 'local' : status.isLocal}
    />
  );
}

function AssistantFormValues({ state }: { state: AssistantState }) {
  const transcript = transcriptOf(state);
  return (
    <>
      <input type="hidden" name="aiProvider" value={state.usedProvider?.provider ?? ''} />
      <input type="hidden" name="aiModel" value={state.usedProvider?.model ?? ''} />
      <input
        type="hidden"
        name="aiTranscript"
        value={transcript.length > 0 ? JSON.stringify(transcript) : ''}
      />
    </>
  );
}
