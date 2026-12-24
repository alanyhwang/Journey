import type {
  CrisisResource,
  ProviderId,
  ReflectEvent,
  ReframeView,
  SuggestionResult,
} from '@journey/backend/shared';

export type AssistantStep = 'reflect' | 'suggest';

export type AssistantPhase =
  'idle' | 'reflecting' | 'reflected' | 'suggesting' | 'suggested' | 'fallback' | 'crisis';

export interface AssistantState {
  phase: AssistantPhase;
  reflection: string;
  answer: string;
  suggestions: string[];
  fallback: string;
  traps: string[];
  usedProvider: { provider: ProviderId; model: string | null } | null;
  crisis: { resources: CrisisResource[]; interruptedStep: AssistantStep } | null;
  acknowledgedSafety: boolean;
  notice: string | null;
}

export type AssistantAction =
  | { type: 'situation-missing' }
  | { type: 'reflection-started' }
  | { type: 'reflection-event'; event: ReflectEvent }
  | { type: 'reflection-failed' }
  | { type: 'suggestions-started' }
  | { type: 'suggestions-received'; result: SuggestionResult; phaseBefore: AssistantPhase }
  | { type: 'suggestions-failed'; phaseBefore: AssistantPhase }
  | { type: 'answer-changed'; answer: string }
  | { type: 'safety-acknowledged' };

const UNREACHABLE = 'Couldn’t reach Journey’s helper just now. You can keep writing by hand.';
const SITUATION_MISSING = 'Write what happened first (step 1), then Journey can help.';

export function initialAssistantState(saved: ReframeView | null | undefined): AssistantState {
  const savedLine = (role: 'assistant' | 'user') =>
    saved?.aiTranscript?.find((line) => line.role === role)?.content ?? '';
  const reflection = savedLine('assistant');
  return {
    phase: reflection ? 'reflected' : 'idle',
    reflection,
    answer: savedLine('user'),
    suggestions: [],
    fallback: '',
    traps: saved?.thinkingTraps ?? [],
    usedProvider: saved?.aiProvider ? { provider: saved.aiProvider, model: saved.aiModel } : null,
    crisis: null,
    acknowledgedSafety: false,
    notice: null,
  };
}

function afterReflectionEvent(state: AssistantState, event: ReflectEvent): AssistantState {
  switch (event.type) {
    case 'start':
      return { ...state, usedProvider: { provider: event.provider, model: event.model } };
    case 'text':
      return { ...state, reflection: state.reflection + event.text };
    case 'crisis':
      return {
        ...state,
        phase: 'crisis',
        crisis: { resources: event.resources, interruptedStep: 'reflect' },
      };
    case 'error':
      return { ...state, phase: 'idle', notice: event.message };
    case 'done':
      return event.refused
        ? { ...state, phase: 'idle', reflection: '', notice: event.message }
        : { ...state, phase: 'reflected' };
  }
}

function afterSuggestions(
  state: AssistantState,
  result: SuggestionResult,
  phaseBefore: AssistantPhase,
): AssistantState {
  switch (result.status) {
    case 'ok':
      return {
        ...state,
        phase: 'suggested',
        suggestions: result.reframes,
        traps: result.traps,
        usedProvider: { provider: result.provider, model: result.model },
      };
    case 'fallback':
      return {
        ...state,
        phase: 'fallback',
        fallback: result.text,
        usedProvider: { provider: result.provider, model: result.model },
      };
    case 'crisis':
      return {
        ...state,
        phase: 'crisis',
        crisis: { resources: result.resources, interruptedStep: 'suggest' },
      };
    case 'refused':
    case 'error':
      return { ...state, phase: phaseBefore, notice: result.message };
  }
}

export function assistantReducer(state: AssistantState, action: AssistantAction): AssistantState {
  switch (action.type) {
    case 'situation-missing':
      return { ...state, notice: SITUATION_MISSING };
    case 'reflection-started':
      return { ...state, phase: 'reflecting', reflection: '', notice: null };
    case 'reflection-event':
      return afterReflectionEvent(state, action.event);
    case 'reflection-failed':
      return { ...state, phase: 'idle', notice: UNREACHABLE };
    case 'suggestions-started':
      return { ...state, phase: 'suggesting', notice: null };
    case 'suggestions-received':
      return afterSuggestions(state, action.result, action.phaseBefore);
    case 'suggestions-failed':
      return { ...state, phase: action.phaseBefore, notice: UNREACHABLE };
    case 'answer-changed':
      return { ...state, answer: action.answer };
    case 'safety-acknowledged':
      return { ...state, acknowledgedSafety: true, crisis: null };
  }
}

export function transcriptOf({ reflection, answer, suggestions }: AssistantState) {
  const transcript: { role: 'assistant' | 'user'; content: string }[] = [];
  if (reflection) transcript.push({ role: 'assistant', content: reflection });
  if (reflection && answer.trim()) transcript.push({ role: 'user', content: answer.trim() });
  if (suggestions.length > 0) {
    transcript.push({ role: 'assistant', content: suggestions.map((s) => `• ${s}`).join('\n') });
  }
  return transcript;
}
