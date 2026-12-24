import { addMonthsToMonth, type IsoMonth, type MonthView } from '@journey/backend/shared';
import { useEffect, useRef, useState } from 'react';

import { fetchMonthView } from '@/lib/api/calendar';

export function useMonthViews(currentMonthView: MonthView, displayedMonth: IsoMonth) {
  const [views, setViews] = useState<Partial<Record<IsoMonth, MonthView>>>({
    [currentMonthView.month]: currentMonthView,
  });
  const [seenView, setSeenView] = useState(currentMonthView);
  const [version, setVersion] = useState(0);
  if (seenView !== currentMonthView) {
    setSeenView(currentMonthView);
    setVersion((v) => v + 1);
    setViews((v) => ({ ...v, [currentMonthView.month]: currentMonthView }));
  }

  const requestedVersions = useRef(new Map<IsoMonth, number>());
  useEffect(() => {
    const requested = requestedVersions.current;
    const load = async (month: IsoMonth) => {
      if (month === currentMonthView.month || requested.get(month) === version) return;
      requested.set(month, version);
      const view = await fetchMonthView(month);
      if (view) setViews((v) => ({ ...v, [month]: view }));
      else requested.delete(month);
    };
    void load(displayedMonth);
    void load(addMonthsToMonth(displayedMonth, -1));
    void load(addMonthsToMonth(displayedMonth, 1));
  }, [displayedMonth, version, currentMonthView.month]);

  return views[displayedMonth];
}
