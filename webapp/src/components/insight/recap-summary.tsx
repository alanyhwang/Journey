'use client';

import type { RecapSummary as Summary } from '@journey/backend/shared';
import Link from 'next/link';

import { ProviderBadge } from '@/components/journal/ai/provider-badge';
import { useAiStatus } from '@/components/providers/ai-status';
import { SparkleIcon } from '@/components/ui/icons';

import { GratitudeConsentPrompt } from './gratitude-consent-prompt';
import { useMonthNote } from './use-month-note';

export function RecapSummary({
  month,
  summary,
  hasEntries,
}: {
  month: string;
  summary: Summary | null;
  hasEntries: boolean;
}) {
  const status = useAiStatus();
  const { state, pending, write, allowGratitude, decline } = useMonthNote(month);

  const ready = Boolean(status?.ready);
  const badge =
    status?.provider && ready ? (
      <ProviderBadge provider={status.provider} model={status.model} isLocal={status.isLocal} />
    ) : null;

  return (
    <section aria-label="A note from Journey" className="bg-[#fff6dc] px-3 py-2.5">
      <h3 className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-meadow uppercase">
        <SparkleIcon scale={1} /> A note from Journey{' '}
        <span className="font-normal normal-case">(optional)</span>
      </h3>
      {summary ? (
        <>
          <p className="font-hand text-xl leading-snug whitespace-pre-wrap">{summary.text}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            <span>Written by {summary.model}</span>
            {ready && state.phase !== 'asking' ? (
              <button
                type="button"
                data-sound="tick"
                disabled={pending}
                onClick={write}
                className="font-display font-bold text-meadow hover:underline disabled:opacity-60"
              >
                {pending ? 'Writing…' : summary.stale ? '✨ Refresh summary' : 'Write it again'}
              </button>
            ) : null}
          </div>
          {summary.stale ? (
            <p className="text-xs text-ink-soft">You’ve written more since this note.</p>
          ) : null}
        </>
      ) : !hasEntries ? (
        <p className="font-hand text-lg text-ink-soft">Write something this month first.</p>
      ) : ready ? (
        <div className="flex flex-col items-start gap-1.5">
          <p className="font-hand text-lg leading-tight text-ink-soft">
            A short, warm paragraph about this month’s themes. It reads this month’s entries,
            including gratitude.
          </p>
          {badge}
          {state.phase === 'asking' ? null : (
            <button
              type="button"
              data-sound="wood"
              disabled={pending}
              onClick={write}
              className="px-frame px-frame-sm px-wood m-1 px-3 py-1 font-display text-sm font-bold"
            >
              {pending ? 'Writing…' : '✨ Write a note about this month'}
            </button>
          )}
        </div>
      ) : (
        <p className="font-hand text-lg leading-tight text-ink-soft">
          {status?.reason ?? 'The AI helper isn’t available.'}{' '}
          <Link href="/settings" data-sound="tick" className="text-meadow hover:underline">
            AI settings →
          </Link>
        </p>
      )}
      {state.phase === 'asking' ? (
        <GratitudeConsentPrompt
          request={state.request}
          pending={pending}
          onAllow={allowGratitude}
          onDecline={decline}
        />
      ) : null}
      {state.phase === 'failed' ? (
        <p role="alert" className="mt-1 text-sm font-bold text-[#a3402c]">
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
