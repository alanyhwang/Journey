import { getCurrentUser, getMonthSummary, isIsoMonth } from '@journey/backend';

/** GET /api/calendar/2026-12 → written days of that month with their mood (for month flipping). */
export async function GET(_request: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  if (!isIsoMonth(month)) {
    return Response.json({ error: 'Month must look like 2026-12' }, { status: 400 });
  }
  const user = await getCurrentUser();
  return Response.json(await getMonthSummary(user, month));
}
