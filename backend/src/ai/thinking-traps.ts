/**
 * Thinking traps (cognitive distortions) the AI may gently name during reframing
 * (plan §5.2). Ids are stable — they're stored on reframes (reframe_details.thinking_traps)
 * and used by the insights page later (§3.10).
 */
export const THINKING_TRAPS = [
  {
    id: 'all-or-nothing',
    name: 'All-or-nothing thinking',
    hint: 'Seeing it as total success or total failure, with no middle ground.',
  },
  {
    id: 'overgeneralising',
    name: 'Overgeneralising',
    hint: 'One bad moment becomes “always” or “never”.',
  },
  {
    id: 'mental-filter',
    name: 'Mental filter',
    hint: 'Noticing only the bad parts and filtering out the rest.',
  },
  {
    id: 'discounting-positives',
    name: 'Discounting the positives',
    hint: 'Good things “don’t count” or were just luck.',
  },
  {
    id: 'mind-reading',
    name: 'Mind reading',
    hint: 'Assuming you know what others are thinking about you.',
  },
  {
    id: 'fortune-telling',
    name: 'Fortune telling',
    hint: 'Predicting that things will turn out badly.',
  },
  {
    id: 'catastrophising',
    name: 'Catastrophising',
    hint: 'Jumping to the worst possible outcome.',
  },
  {
    id: 'emotional-reasoning',
    name: 'Emotional reasoning',
    hint: '“I feel it, so it must be true.”',
  },
  {
    id: 'should-statements',
    name: '“Should” statements',
    hint: 'Rigid rules about how you or others must be.',
  },
  {
    id: 'labelling',
    name: 'Labelling',
    hint: 'Turning one mistake into a label like “I’m useless”.',
  },
  {
    id: 'personalising',
    name: 'Personalising',
    hint: 'Taking the blame for things that weren’t all yours.',
  },
  {
    id: 'blaming',
    name: 'Blaming',
    hint: 'Putting it all on someone else, leaving no room to act.',
  },
] as const;

export type ThinkingTrapId = (typeof THINKING_TRAPS)[number]['id'];

export const THINKING_TRAP_IDS = THINKING_TRAPS.map((t) => t.id) as [
  ThinkingTrapId,
  ...ThinkingTrapId[],
];

const byId = new Map<string, (typeof THINKING_TRAPS)[number]>(THINKING_TRAPS.map((t) => [t.id, t]));

export function thinkingTrap(id: string) {
  return byId.get(id) ?? null;
}

export function isThinkingTrapId(id: string): id is ThinkingTrapId {
  return byId.has(id);
}
