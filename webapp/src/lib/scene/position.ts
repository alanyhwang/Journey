import { daysInMonth, type IsoDate, type IsoMonth } from '@journey/backend/shared';

export function positionOfDate(date: IsoDate): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return m - 1 + (d - 1) / daysInMonth(y, m);
}

export function positionOfMonth(month: IsoMonth): number {
  return Number(month.slice(5, 7)) - 1 + 0.5;
}
