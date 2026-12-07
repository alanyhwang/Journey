import type { HappyReminderView } from '@journey/backend/shared';
import { describe, expect, it } from 'vitest';

import { reminderHeadline, welcomeMessage } from '@/lib/welcome';

const today = '2026-12-07';
const last = (lastWrittenOn: string | null, entryCount = 3) => ({
  lastWrittenAt: lastWrittenOn ? `${lastWrittenOn}T12:00:00.000Z` : null,
  lastWrittenOn,
  entryCount,
});

describe('welcomeMessage', () => {
  it('greets a brand-new journal', () => {
    expect(welcomeMessage(last(null, 0), today, 'Ying').title).toBe(
      'Welcome to your journal, Ying!',
    );
  });

  it.each([
    ['2026-12-07', 'Great to see you again today, Ying!', 'already written today'],
    ['2026-12-06', 'Welcome back, Ying!', 'You last wrote yesterday.'],
    ['2026-12-03', 'Welcome back, Ying!', 'Your last entry was 4 days ago (Thu, Dec 3).'],
    ['2026-10-01', 'It’s been a little while, Ying — welcome back!', 'No pressure'],
  ])('last wrote %s → "%s"', (date, title, detail) => {
    const msg = welcomeMessage(last(date), today, 'Ying');
    expect(msg.title).toBe(title);
    expect(msg.detail).toContain(detail);
  });
});

describe('reminderHeadline', () => {
  const base: HappyReminderView = {
    entryId: '00000000-0000-4000-8000-000000000001',
    date: '2025-12-07',
    body: 'Snow day',
    moodRating: 5,
    kind: 'on_this_day',
    span: 'year',
  };

  it('uses "on this day" phrasing for anniversaries', () => {
    expect(reminderHeadline(base, today)).toBe('One year ago today, you were grateful for…');
    expect(reminderHeadline({ ...base, span: 'half-year' }, today)).toContain(
      'Six months ago today',
    );
  });

  it('otherwise uses a template that mentions the date and stays stable per entry', () => {
    const r = { ...base, kind: 'reminder' as const, span: null, date: '2026-10-12' };
    const headline = reminderHeadline(r, today);
    expect(headline).toContain('Mon, Oct 12');
    expect(reminderHeadline(r, today)).toBe(headline);
  });
});
