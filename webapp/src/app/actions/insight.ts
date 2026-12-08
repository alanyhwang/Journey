'use server';

import { getCurrentUser, isIsoMonth, summarizeMonth, type SummaryResult } from '@journey/backend';
import { refresh } from 'next/cache';

import { formatMonthTitle } from '@/lib/calendar-grid';

/** Writes (or rewrites) the AI note on a month's recap (plan §3.9). Only when asked. */
export async function summarizeMonthAction(month: string): Promise<SummaryResult> {
  if (!isIsoMonth(month)) return { status: 'error', code: 'invalid', message: 'Not a month.' };
  const user = await getCurrentUser();
  const result = await summarizeMonth(user, month, formatMonthTitle(month));
  if (result.status === 'ok') refresh();
  return result;
}
