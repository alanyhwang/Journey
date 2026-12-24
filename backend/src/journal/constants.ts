export const MAX_TEXT = 5000;
export const MAX_EMOTIONS = 8;

export const EMOTIONS = [
  'sad',
  'anxious',
  'angry',
  'frustrated',
  'hurt',
  'lonely',
  'ashamed',
  'guilty',
  'scared',
  'overwhelmed',
  'disappointed',
  'tired',
] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const HIGHLIGHT_START = '«';
export const HIGHLIGHT_STOP = '»';
