import { describe, expect, it } from 'vitest';

import {
  anniversarySpan,
  chooseReminder,
  type ReminderCandidate,
} from '../../../src/reminders/choose';

const today = '2026-12-07';
const c = (entryId: string, date: string, moodRating: number | null = null): ReminderCandidate => ({
  entryId,
  date,
  body: `entry ${entryId}`,
  moodRating,
});
const first = () => 0; // deterministic "random": always the first match

describe('chooseReminder', () => {
  it('prefers "on this day" — a year ago first, then six months, then a month', () => {
    const list = [
      c('month', '2026-11-07'),
      c('half', '2026-06-07'),
      c('year', '2025-12-07'),
      c('happy', '2026-10-01', 5),
    ];
    expect(chooseReminder(list, today, new Set(), first)).toMatchObject({
      kind: 'on_this_day',
      span: 'year',
      candidate: { entryId: 'year' },
    });
    expect(
      chooseReminder(
        list.filter((x) => x.entryId !== 'year'),
        today,
        new Set(),
        first,
      ),
    ).toMatchObject({
      span: 'half-year',
    });
  });

  it('falls back to a 4–5 flower entry, then to any entry', () => {
    const list = [c('meh', '2026-10-01', 2), c('glad', '2026-10-02', 4)];
    expect(chooseReminder(list, today, new Set(), first)).toMatchObject({
      kind: 'reminder',
      candidate: { entryId: 'glad' },
    });
    expect(chooseReminder([c('meh', '2026-10-01', 2)], today, new Set(), first)).toMatchObject({
      candidate: { entryId: 'meh' },
    });
  });

  it('never picks today’s entries or recently shown ones', () => {
    const list = [c('today', today, 5), c('shown', '2025-12-07', 5)];
    expect(chooseReminder(list, today, new Set(['shown']), first)).toBeNull();
  });

  it('returns null for an empty journal', () => {
    expect(chooseReminder([], today, new Set())).toBeNull();
  });
});

describe('anniversarySpan', () => {
  it('labels exact anniversaries only', () => {
    expect(anniversarySpan('2025-12-07', today)).toBe('year');
    expect(anniversarySpan('2026-06-07', today)).toBe('half-year');
    expect(anniversarySpan('2026-11-07', today)).toBe('month');
    expect(anniversarySpan('2026-11-08', today)).toBeNull();
  });
});
