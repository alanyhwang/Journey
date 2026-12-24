'use client';

import { useEffect } from 'react';

import { syncTimezoneAction } from '@/app/actions/journal';

export function TimezoneSync({ current }: { current: string }) {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== current) void syncTimezoneAction(tz);
  }, [current]);
  return null;
}
