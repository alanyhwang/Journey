import { THINKING_TRAPS } from './thinking-traps';
import type { ChatMessage } from './types';

/*
 * All AI prompts live here (plan §5.4–5.5). Written to work on small local models too:
 * short, explicit, one example, plain text. Never logged — they contain journal text.
 */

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

/** The writer's notes from steps 1–3, as one message in their own voice. */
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

/** Step 4 (plan §5.2): validation, possible thinking traps, one or two Socratic questions. */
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
  /** Journey's reflection from step 4, if the writer asked for one. */
  reflection: string;
  /** The writer's answer to the reflection's questions, if any. */
  answer: string;
}

/** Step 5 (plan §5.2): two or three balanced alternative thoughts + which traps were at play. */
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

/** For servers without native JSON-schema output: ask for the JSON shape, with one example. */
export const SUGGESTION_JSON_INSTRUCTION = `Reply with only a JSON object and nothing else, in exactly this shape:
{"traps": ["mind-reading"], "reframes": ["First alternative thought.", "Second alternative thought.", "Third alternative thought."]}`;

export const JSON_RETRY_MESSAGE =
  'That wasn’t a valid JSON object in the shape I asked for. Reply again with only the JSON object, nothing else.';

// ── Monthly recap summary (plan §3.9) ────────────────────────────────────────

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

/** Per entry and in total, so a busy month still fits a small local model. */
const ENTRY_CHARS = 300;
const TOTAL_CHARS = 7000;

const clip = (text: string, n: number) =>
  text.length > n ? `${text.slice(0, n - 1).trimEnd()}…` : text;

/** The month's entries as one message, oldest first. */
export function summaryMessages(monthTitle: string, list: MonthEntryForSummary[]): ChatMessage[] {
  const lines: string[] = [];
  let used = 0;
  for (const e of list) {
    const line =
      e.type === 'gratitude'
        ? `${e.date} · grateful for: ${clip(e.body, ENTRY_CHARS)}`
        : `${e.date} · hard moment: ${clip(e.body, ENTRY_CHARS)}${
            e.reframe ? ` → kinder view: ${clip(e.reframe, ENTRY_CHARS)}` : ''
          }`;
    if (used + line.length > TOTAL_CHARS) break;
    lines.push(line);
    used += line.length;
  }
  return [
    {
      role: 'user',
      content: `Here is my journal for ${monthTitle}:\n\n${lines.join('\n')}\n\nPlease write my note for the month.`,
    },
  ];
}
