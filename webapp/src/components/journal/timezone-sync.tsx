'use client';

import { useTimezoneSync } from './use-timezone-sync';

export function TimezoneSync({ current }: { current: string }) {
  useTimezoneSync(current);
  return null;
}
