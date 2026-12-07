import {
  daysBetween,
  type HappyReminderView,
  type IsoDate,
  type LastWritten,
} from '@journey/backend/shared';

import { formatShortDate, relativeDay } from './format-date';

/**
 * Welcome-back wording (plan §3.1). Friendly copy that changes with the gap — never guilt.
 */
export function welcomeMessage(
  last: LastWritten,
  today: IsoDate,
  name: string,
): { title: string; detail: string } {
  if (last.entryCount === 0 || !last.lastWrittenOn) {
    return {
      title: `Welcome to your journal, ${name}!`,
      detail:
        'This is your cozy corner for good moments and gentle reframes. Start with one small thing you’re grateful for.',
    };
  }

  const days = daysBetween(last.lastWrittenOn, today);
  const when = formatShortDate(last.lastWrittenOn, today);
  if (days <= 0) {
    return {
      title: `Great to see you again today, ${name}!`,
      detail: 'You’ve already written today. Add more whenever something comes to mind.',
    };
  }
  if (days === 1) {
    return { title: `Welcome back, ${name}!`, detail: 'You last wrote yesterday.' };
  }
  if (days < 30) {
    return {
      title: `Welcome back, ${name}!`,
      detail: `Your last entry was ${days} days ago (${when}).`,
    };
  }
  return {
    title: `It’s been a little while, ${name} — welcome back!`,
    detail: `Your last entry was ${relativeDay(last.lastWrittenOn, today)} (${when}). No pressure: one small thing is plenty.`,
  };
}

const TEMPLATES = [
  (d: string) => `Hey, btw, this made you happy on ${d}!`,
  (d: string) => `Remember this? From ${d}:`,
  (d: string) => `Past you says hi! On ${d} you wrote:`,
];

/** The happy reminder's heading (plan §3.8): "on this day" phrasing, else a rotating template. */
export function reminderHeadline(reminder: HappyReminderView, today: IsoDate): string {
  if (reminder.kind === 'on_this_day' && reminder.span) {
    const ago = { year: 'One year', 'half-year': 'Six months', month: 'One month' }[reminder.span];
    return `${ago} ago today, you were grateful for…`;
  }
  // Stable per entry, so a reload shows the same wording.
  let hash = 0;
  for (const ch of reminder.entryId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const template = TEMPLATES[hash % TEMPLATES.length] as (d: string) => string;
  return template(formatShortDate(reminder.date, today));
}
