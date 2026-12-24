import { THINKING_TRAPS } from './thinking-traps';
import type { ChatMessage } from './types';

export const SYSTEM_PROMPT = `You are Journey, a warm and gentle companion inside a personal journal. You help the writer look at a hard moment from a kinder, more balanced angle, using ideas from cognitive behavioural therapy.

How to respond:
- Validate the feeling first, briefly and sincerely. Then explore.
- Be concise and plain-spoken. Never preachy, never falsely cheerful.
- You are not a therapist: never diagnose or give medical advice.
- Don't dismiss real problems. The goal is a balanced, compassionate view, not pretending things are fine.
- Offer, don't impose. The writer stays in control.
- If the writer mentions wanting to hurt themselves or someone else, being in danger, or abuse: stop the exercise, respond with care, and encourage them to reach out to someone they trust, a local crisis line or emergency services. Do nothing else.`;

export interface ReframeContext {
  situation: string;
  emotions: string[];
  automaticThought: string;
  moodBefore: number | null;
}

const TRAP_LIST = THINKING_TRAPS.map((t) => `${t.name} (${t.hint})`).join('; ');
const TRAP_IDS = THINKING_TRAPS.map((t) => t.id).join(', ');

export function describeMoment(context: ReframeContext): string {
  const feelings = context.emotions.length > 0 ? context.emotions.join(', ') : 'not sure';
  const mood = context.moodBefore === null ? '' : ` (mood ${context.moodBefore} of 5)`;
  const lines = [
    `What happened: ${context.situation}`,
    `How I felt: ${feelings}${mood}`,
    `What went through my mind: ${context.automaticThought || '(I haven’t put it into words yet)'}`,
  ];
  return `Here is a hard moment from my journal.\n\n${lines.join('\n')}`;
}

export function reflectionMessages(context: ReframeContext): ChatMessage[] {
  return [
    {
      role: 'user',
      content: `${describeMoment(context)}

Please reply in plain text, under 120 words, in three short parts:
1. One or two sentences acknowledging how this felt.
2. Gently name one or two thinking traps that might be showing up, saying why in a few words. Present them as possibilities, not verdicts. Choose from: ${TRAP_LIST}.
3. One or two open questions to help me look at it differently, like “What would you say to a friend who thought this?”

No headings, no bullet lists, no sign-off.`,
    },
  ];
}

export interface SuggestionContext extends ReframeContext {
  reflection: string;
  answer: string;
}

export function suggestionMessages(context: SuggestionContext): ChatMessage[] {
  const messages: ChatMessage[] = [];
  if (context.reflection.trim()) {
    messages.push({ role: 'user', content: describeMoment(context) });
    messages.push({ role: 'assistant', content: context.reflection.trim() });
  }
  const opening = messages.length > 0 ? '' : `${describeMoment(context)}\n\n`;
  const answer = context.answer.trim()
    ? `My thoughts on your questions: ${context.answer.trim()}\n\n`
    : '';
  messages.push({
    role: 'user',
    content: `${opening}${answer}Now suggest 3 kinder, more balanced thoughts I could hold instead of my original thought. Each one: first person, one or two sentences, realistic (not “everything is fine”), and different from the others. Also list which thinking traps were most likely at play, by id, from: ${TRAP_IDS}.`,
  });
  return messages;
}

export const SUGGESTION_JSON_INSTRUCTION = `Reply with only a JSON object and nothing else, in exactly this shape:
{"traps": ["mind-reading"], "reframes": ["First alternative thought.", "Second alternative thought.", "Third alternative thought."]}`;

export const JSON_RETRY_MESSAGE =
  'That wasn’t a valid JSON object in the shape I asked for. Reply again with only the JSON object, nothing else.';

export const SUMMARY_SYSTEM_PROMPT = `You are Journey, a warm and gentle companion inside a personal journal. At the end of a month you write the writer a short note reflecting their month back to them.

How to write it:
- One paragraph of 3–4 sentences, under 90 words, speaking to the writer as "you".
- Notice the themes: what kept bringing them joy, the people and small things they were grateful for, and how they met hard moments.
- Be specific (use what they wrote), warm and plain-spoken. Never preachy, never falsely cheerful.
- Don't diagnose, judge, give advice or invent anything they didn't write.
- If an entry suggests they may be in danger, gently encourage reaching out to someone they trust or a local support line.
- Plain text only: no headings, lists or sign-off.`;

export interface MonthEntryForSummary {
  date: string;
  type: 'gratitude' | 'reframe';
  body: string;
  reframe: string | null;
}

const MAX_ENTRY_CHARS = 300;
const MAX_JOURNAL_CHARS = 7000;

const clip = (text: string) =>
  text.length > MAX_ENTRY_CHARS ? `${text.slice(0, MAX_ENTRY_CHARS - 1).trimEnd()}…` : text;

function describeEntry({ date, type, body, reframe }: MonthEntryForSummary): string {
  if (type === 'gratitude') return `${date} · grateful for: ${clip(body)}`;
  const kinderView = reframe ? ` → kinder view: ${clip(reframe)}` : '';
  return `${date} · hard moment: ${clip(body)}${kinderView}`;
}

function takeWithinLimit(lines: string[], maxChars: number): string[] {
  const kept: string[] = [];
  let used = 0;
  for (const line of lines) {
    if (used + line.length > maxChars) break;
    kept.push(line);
    used += line.length;
  }
  return kept;
}

export function summaryMessages(
  monthTitle: string,
  written: MonthEntryForSummary[],
): ChatMessage[] {
  const lines = takeWithinLimit(written.map(describeEntry), MAX_JOURNAL_CHARS);
  return [
    {
      role: 'user',
      content: `Here is my journal for ${monthTitle}:\n\n${lines.join('\n')}\n\nPlease write my note for the month.`,
    },
  ];
}
