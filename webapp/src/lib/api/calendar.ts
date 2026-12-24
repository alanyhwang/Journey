import type { IsoMonth, MonthView } from '@journey/backend/shared';

export async function fetchMonthView(month: IsoMonth): Promise<MonthView | null> {
  try {
    const response = await fetch(`/api/calendar/${month}`);
    return response.ok ? ((await response.json()) as MonthView) : null;
  } catch {
    return null;
  }
}
