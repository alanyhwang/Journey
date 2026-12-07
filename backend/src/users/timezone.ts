import { eq } from 'drizzle-orm';

import { isValidTimezone } from '../dates';
import { getDb } from '../db';
import { users, type User } from '../db/schema';

/**
 * Follows the browser's timezone while the user hasn't set one by hand (plan §3.13:
 * "auto-detected and editable"). Returns true when the stored timezone changed.
 */
export async function syncBrowserTimezone(
  user: Pick<User, 'id' | 'timezone' | 'timezoneAuto'>,
  browserTimezone: string,
): Promise<boolean> {
  if (!user.timezoneAuto) return false;
  if (!isValidTimezone(browserTimezone)) return false;
  if (browserTimezone === user.timezone) return false;
  await getDb().update(users).set({ timezone: browserTimezone }).where(eq(users.id, user.id));
  return true;
}
