import type { GratitudeConsentRequest } from '@journey/backend/shared';

import { WoodenButton } from '@/components/ui/wooden-button';
import { useFocusOnMount } from '@/hooks/use-focus-on-mount';
import { countNoun } from '@/lib/count-noun';

export function GratitudeConsentPrompt({
  request,
  pending,
  onAllow,
  onDecline,
}: {
  request: GratitudeConsentRequest;
  pending: boolean;
  onAllow: () => void;
  onDecline: () => void;
}) {
  const { providerLabel, gratitudeCount } = request;
  const promptRef = useFocusOnMount<HTMLDivElement>();
  return (
    <div
      ref={promptRef}
      role="group"
      tabIndex={-1}
      aria-label={`Send gratitude entries to ${providerLabel}?`}
      className="mt-1.5 flex flex-col gap-1.5 outline-none"
    >
      <p className="font-hand text-lg leading-tight">
        To write this note, Journey sends this month’s entries to {providerLabel}, including{' '}
        {countNoun(gratitudeCount, 'gratitude entry', 'gratitude entries')}. Is that okay this time?
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <WoodenButton size="sm" disabled={pending} onClick={onAllow}>
          {pending ? 'Writing…' : 'Send and write'}
        </WoodenButton>
        <button
          type="button"
          data-sound="tick"
          disabled={pending}
          onClick={onDecline}
          className="text-sm font-bold text-meadow hover:underline disabled:opacity-60"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
