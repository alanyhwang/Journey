import { addDays, monthBounds, type IsoDate, type IsoMonth } from '@journey/backend/shared';

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function buildMonthGrid(month: IsoMonth): (IsoDate | null)[][] {
  const { first, last } = monthBounds(month);
  const lead = new Date(`${first}T00:00:00Z`).getUTCDay();
  const count = Number(last.slice(8, 10));
  const cells: (IsoDate | null)[] = Array.from({ length: 42 }, () => null);
  for (let i = 0; i < count; i++) cells[lead + i] = addDays(first, i);
  return Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export function formatMonthTitle(month: IsoMonth): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${month}-01T00:00:00Z`));
}

export function moodColor(mood: number | null): string {
  if (mood === null) return '#9FCB8C';
  if (mood < 1.5) return '#A9C1DA';
  if (mood < 2.5) return '#C3B1E1';
  if (mood < 3.5) return '#F6C744';
  if (mood < 4.5) return '#F4A261';
  return '#E58C8A';
}

export function moodSize(mood: number | null): number {
  if (mood === null) return 28;
  return Math.round(24 + (Math.max(0, Math.min(5, mood)) / 5) * 16);
}
