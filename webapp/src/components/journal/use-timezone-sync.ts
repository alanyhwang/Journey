import { useEffect } from 'react';

import { syncTimezoneAction } from '@/app/actions/journal';

export function useTimezoneSync(savedTimezone: string) {
  useEffect(() => {
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browserTimezone && browserTimezone !== savedTimezone) {
      void syncTimezoneAction(browserTimezone);
    }
  }, [savedTimezone]);
}
