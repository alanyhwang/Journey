/**
 * Thinking traps (cognitive distortions) the AI may gently name during reframing
 * (plan §5.2). Ids are stable — they're stored on reframes (reframe_details.thinking_traps)
 * and used by the insights page (§3.10), which also shows each one's short example.
 */
export const THINKING_TRAPS = [
  {
    id: 'all-or-nothing',
    name: 'All-or-nothing thinking',
    hint: 'Seeing it as total success or total failure, with no middle ground.',
    example: '“I missed one workout, so the whole week is ruined.”',
  },
  {
    id: 'overgeneralising',
    name: 'Overgeneralising',
    hint: 'One bad moment becomes “always” or “never”.',
    example: '“The bus was late again. Nothing ever goes my way.”',
  },
  {
    id: 'mental-filter',
    name: 'Mental filter',
    hint: 'Noticing only the bad parts and filtering out the rest.',
    example: 'Ten kind comments and one critical one — and only the critical one stays with you.',
  },
  {
    id: 'discounting-positives',
    name: 'Discounting the positives',
    hint: 'Good things “don’t count” or were just luck.',
    example: '“They only said it went well to be nice.”',
  },
  {
    id: 'mind-reading',
    name: 'Mind reading',
    hint: 'Assuming you know what others are thinking about you.',
    example: '“She didn’t reply, so she must be annoyed with me.”',
  },
  {
    id: 'fortune-telling',
    name: 'Fortune telling',
    hint: 'Predicting that things will turn out badly.',
    example: '“The interview is going to go badly, I just know it.”',
  },
  {
    id: 'catastrophising',
    name: 'Catastrophising',
    hint: 'Jumping to the worst possible outcome.',
    example: '“If I make a mistake in this email, I’ll lose my job.”',
  },
  {
    id: 'emotional-reasoning',
    name: 'Emotional reasoning',
    hint: '“I feel it, so it must be true.”',
    example: '“I feel like a burden, so I must be one.”',
  },
  {
    id: 'should-statements',
    name: '“Should” statements',
    hint: 'Rigid rules about how you or others must be.',
    example: '“I should be able to handle all this without help.”',
  },
  {
    id: 'labelling',
    name: 'Labelling',
    hint: 'Turning one mistake into a label like “I’m useless”.',
    example: '“I forgot her birthday. I’m a terrible friend.”',
  },
  {
    id: 'personalising',
    name: 'Personalising',
    hint: 'Taking the blame for things that weren’t all yours.',
    example: '“The party was quiet — it must have been because I was there.”',
  },
  {
    id: 'blaming',
    name: 'Blaming',
    hint: 'Putting it all on someone else, leaving no room to act.',
    example: '“I’m only stressed because of them.”',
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
