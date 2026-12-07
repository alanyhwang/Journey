'use client';

import { useEffect } from 'react';

import { syncTimezoneAction } from '@/app/journal/actions';

/** Tells the server the browser's timezone so "today" matches the user's day (plan §3.13). */
export function TimezoneSync({ current }: { current: string }) {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== current) void syncTimezoneAction(tz);
  }, [current]);
  return null;
}
