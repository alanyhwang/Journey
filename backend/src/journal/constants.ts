/** Client-safe journal constants (re-exported from @journey/backend/shared). */

export const MAX_TEXT = 5000;
export const MAX_EMOTIONS = 8;

/** Emotion chips offered in the reframe panel (plan §5.2). Free text is not allowed. */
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
