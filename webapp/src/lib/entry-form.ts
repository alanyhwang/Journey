import type { ReframeInput } from '@journey/backend';

import { moodValue, textValue, textValues } from './form-values';

const LOW_MOOD_MAX = 2;

export const isLowMood = (mood: number | null): boolean => mood !== null && mood <= LOW_MOOD_MAX;

function transcriptFrom(data: FormData): ReframeInput['aiTranscript'] {
  const json = textValue(data, 'aiTranscript');
  if (!json) return null;
  try {
    return JSON.parse(json) as ReframeInput['aiTranscript'];
  } catch {
    return null;
  }
}

export function gratitudeFrom(data: FormData) {
  return {
    body: textValue(data, 'body'),
    moodRating: moodValue(data, 'moodRating'),
    tags: textValues(data, 'tags'),
  };
}

export function unvalidatedReframeFrom(data: FormData) {
  return {
    situation: textValue(data, 'situation'),
    emotions: textValues(data, 'emotions') as ReframeInput['emotions'],
    automaticThought: textValue(data, 'automaticThought'),
    finalReframe: textValue(data, 'finalReframe'),
    moodBefore: moodValue(data, 'moodBefore'),
    moodAfter: moodValue(data, 'moodAfter'),
    thinkingTraps: textValues(data, 'thinkingTraps') as ReframeInput['thinkingTraps'],
    aiProvider: (textValue(data, 'aiProvider') || null) as ReframeInput['aiProvider'],
    aiModel: textValue(data, 'aiModel') || null,
    aiTranscript: transcriptFrom(data),
    tags: textValues(data, 'tags'),
  };
}
