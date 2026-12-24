import type { GratitudeConsentRequest, ProviderId } from '@journey/backend/shared';
import { useState, useTransition } from 'react';

import { summarizeMonthAction } from '@/app/actions/insight';

type MonthNoteState =
  | { phase: 'idle' }
  | { phase: 'asking'; request: GratitudeConsentRequest }
  | { phase: 'failed'; message: string };

export function useMonthNote(month: string) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<MonthNoteState>({ phase: 'idle' });

  const requestNote = (gratitudeConsentProvider: ProviderId | null) =>
    startTransition(async () => {
      const result = await summarizeMonthAction(month, gratitudeConsentProvider);
      if (result.status === 'needs_gratitude_consent') {
        setState({ phase: 'asking', request: result });
      } else if (result.status === 'error' || result.status === 'refused') {
        setState({ phase: 'failed', message: result.message });
      } else {
        setState({ phase: 'idle' });
      }
    });

  return {
    state,
    pending,
    write: () => {
      setState({ phase: 'idle' });
      requestNote(null);
    },
    allowGratitude: () => {
      if (state.phase === 'asking') requestNote(state.request.provider);
    },
    decline: () => setState({ phase: 'idle' }),
  };
}
