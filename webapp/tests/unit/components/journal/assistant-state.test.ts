import { describe, expect, it } from 'vitest';

import {
  assistantReducer,
  initialAssistantState,
  transcriptOf,
  type AssistantAction,
  type AssistantState,
} from '@/components/journal/ai/assistant-state';

const START: AssistantAction = {
  type: 'reflection-event',
  event: { type: 'start', provider: 'local', model: 'llama', isLocal: true },
};
const text = (value: string): AssistantAction => ({
  type: 'reflection-event',
  event: { type: 'text', text: value },
});
const done = (refused: boolean, message: string | null): AssistantAction => ({
  type: 'reflection-event',
  event: { type: 'done', text: '', refused, message },
});
const run = (actions: AssistantAction[], from: AssistantState = initialAssistantState(null)) =>
  actions.reduce(assistantReducer, from);

const savedReframe = {
  emotions: [],
  automaticThought: '',
  thinkingTraps: ['mind_reading'],
  finalReframe: '',
  moodBefore: null,
  moodAfter: null,
  status: 'draft' as const,
  aiProvider: 'local' as const,
  aiModel: 'llama',
  aiTranscript: [
    { role: 'assistant' as const, content: 'What else could be true?' },
    { role: 'user' as const, content: 'They were busy' },
  ],
};

describe('assistantReducer', () => {
  it('reopens a saved reframe with its reflection, answer and provider', () => {
    expect(initialAssistantState(savedReframe)).toMatchObject({
      phase: 'reflected',
      reflection: 'What else could be true?',
      answer: 'They were busy',
      traps: ['mind_reading'],
      usedProvider: { provider: 'local', model: 'llama' },
    });
  });

  it('gathers a streamed reflection', () => {
    const state = run([{ type: 'reflection-started' }, START, text('Hello '), text('you')]);
    expect(state).toMatchObject({ phase: 'reflecting', reflection: 'Hello you' });
    expect(run([done(false, null)], state).phase).toBe('reflected');
  });

  it('drops a refused reflection and shows why', () => {
    const state = run([{ type: 'reflection-started' }, START, text('Hm'), done(true, 'No.')]);
    expect(state).toMatchObject({ phase: 'idle', reflection: '', notice: 'No.' });
  });

  it('returns to the earlier phase when suggestions fail, keeping the reflection', () => {
    const reflected = run([{ type: 'reflection-started' }, text('Hi'), done(false, null)]);
    const state = run(
      [{ type: 'suggestions-started' }, { type: 'suggestions-failed', phaseBefore: 'reflected' }],
      reflected,
    );
    expect(state).toMatchObject({ phase: 'reflected', reflection: 'Hi' });
    expect(state.notice).toContain('keep writing by hand');
  });

  it('remembers which step a crisis interrupted, and the acknowledgement afterwards', () => {
    const crisis = run([
      {
        type: 'suggestions-received',
        phaseBefore: 'idle',
        result: { status: 'crisis', kind: 'self_harm', resources: [] } as never,
      },
    ]);
    expect(crisis).toMatchObject({ phase: 'crisis', crisis: { interruptedStep: 'suggest' } });
    expect(run([{ type: 'safety-acknowledged' }], crisis)).toMatchObject({
      acknowledgedSafety: true,
      crisis: null,
    });
  });
});

describe('transcriptOf', () => {
  it('leaves out an answer when there is no reflection to answer', () => {
    expect(transcriptOf({ ...initialAssistantState(null), answer: 'Hello' })).toEqual([]);
  });

  it('records reflection, trimmed answer and suggestions in order', () => {
    expect(
      transcriptOf({
        ...initialAssistantState(null),
        reflection: 'Why?',
        answer: ' Because ',
        suggestions: ['One', 'Two'],
      }),
    ).toEqual([
      { role: 'assistant', content: 'Why?' },
      { role: 'user', content: 'Because' },
      { role: 'assistant', content: '• One\n• Two' },
    ]);
  });
});
