import type { ReframeView } from '@journey/backend/shared';
import { useEffect, useReducer, useRef } from 'react';

import { suggestReframesAction } from '@/app/actions/ai';
import { streamReflection } from '@/lib/api/reflection';
import type { Moment } from '@/lib/reframe-moment';

import { assistantReducer, initialAssistantState } from './assistant-state';

export function useReframeAssistant({
  saved,
  readMoment,
  onTrapsFound,
}: {
  saved: ReframeView | null | undefined;
  readMoment: () => Moment;
  onTrapsFound: (traps: string[]) => void;
}) {
  const [state, dispatch] = useReducer(assistantReducer, saved, initialAssistantState);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const momentWithSituation = () => {
    const moment = readMoment();
    if (moment.situation.trim()) return moment;
    dispatch({ type: 'situation-missing' });
    return null;
  };

  const reflect = async (acknowledgedSafety = state.acknowledgedSafety) => {
    const moment = momentWithSituation();
    if (!moment) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    dispatch({ type: 'reflection-started' });
    try {
      const events = streamReflection({ ...moment, acknowledgedSafety }, controller.signal);
      for await (const event of events) dispatch({ type: 'reflection-event', event });
    } catch {
      if (!controller.signal.aborted) dispatch({ type: 'reflection-failed' });
    }
  };

  const suggest = async (acknowledgedSafety = state.acknowledgedSafety) => {
    const moment = momentWithSituation();
    if (!moment) return;
    const hasReflection = state.phase === 'reflected';
    const phaseBefore = hasReflection ? 'reflected' : 'idle';
    dispatch({ type: 'suggestions-started' });
    const result = await suggestReframesAction({
      ...moment,
      reflection: hasReflection ? state.reflection : '',
      answer: hasReflection ? state.answer : '',
      acknowledgedSafety,
    }).catch(() => null);
    if (!result) {
      dispatch({ type: 'suggestions-failed', phaseBefore });
      return;
    }
    dispatch({ type: 'suggestions-received', result, phaseBefore });
    if (result.status === 'ok') onTrapsFound(result.traps);
  };

  const continueAfterCrisis = () => {
    const step = state.crisis?.interruptedStep;
    dispatch({ type: 'safety-acknowledged' });
    void (step === 'reflect' ? reflect(true) : suggest(true));
  };

  return {
    state,
    reflect: () => void reflect(),
    suggest: () => void suggest(),
    changeAnswer: (answer: string) => dispatch({ type: 'answer-changed', answer }),
    continueAfterCrisis,
  };
}
