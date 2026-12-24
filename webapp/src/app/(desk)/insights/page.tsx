import { getCurrentUser, getInsights } from '@journey/backend';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { InsightsView } from '@/components/insight/insights-view';

export const metadata: Metadata = { title: 'Insights · Journey' };

export default async function InsightsPage() {
  await connection();
  const user = await getCurrentUser();
  return <InsightsView insights={await getInsights(user)} />;
}
