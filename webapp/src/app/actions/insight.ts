'use server';

import {
  getCurrentUser,
  isIsoMonth,
  summarizeMonth,
  type ProviderId,
  type SummaryResult,
} from '@journey/backend';
import { refresh } from 'next/cache';

import { formatMonthTitle } from '@/lib/calendar-grid';

export async function summarizeMonthAction(
  month: string,
  gratitudeConsentProvider: ProviderId | null,
): Promise<SummaryResult> {
  if (!isIsoMonth(month)) return { status: 'error', code: 'invalid', message: 'Not a month.' };
  const user = await getCurrentUser();
  const result = await summarizeMonth(
    user,
    month,
    formatMonthTitle(month),
    gratitudeConsentProvider,
  );
  if (result.status === 'ok') refresh();
  return result;
}
