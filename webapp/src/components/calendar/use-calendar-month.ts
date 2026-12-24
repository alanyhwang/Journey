import {
  addMonthsToMonth,
  isIsoDate,
  monthOf,
  type IsoDate,
  type IsoMonth,
} from '@journey/backend/shared';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';

import { usePreferences } from '@/components/providers/preferences-provider';

const WHEEL_COOLDOWN_MS = 450;
const MIN_WHEEL_DELTA = 20;

function openDateFrom(pathname: string, today: IsoDate): IsoDate | null {
  if (pathname === '/') return today;
  const date = /^\/journal\/([^/]+)$/.exec(pathname)?.[1];
  return date && isIsoDate(date) && date <= today ? date : null;
}

export function useCalendarMonth(today: IsoDate) {
  const { play } = usePreferences();
  const openDate = openDateFrom(usePathname(), today);
  const [month, setMonth] = useState<IsoMonth>(monthOf(openDate ?? today));
  const [slide, setSlide] = useState<'forward' | 'back' | null>(null);
  const lastWheelAt = useRef(0);

  const slideTo = (to: IsoMonth) => {
    if (to === month) return;
    setSlide(to > month ? 'forward' : 'back');
    setMonth(to);
  };

  const [followedDate, setFollowedDate] = useState(openDate);
  if (followedDate !== openDate) {
    setFollowedDate(openDate);
    if (openDate) slideTo(monthOf(openDate));
  }

  const showMonth = (to: IsoMonth) => {
    play('calendar');
    slideTo(to);
  };
  const stepMonths = (delta: number) => showMonth(addMonthsToMonth(month, delta));

  const wheelMonths = (deltaY: number) => {
    if (Math.abs(deltaY) < MIN_WHEEL_DELTA) return;
    const now = Date.now();
    if (now - lastWheelAt.current < WHEEL_COOLDOWN_MS) return;
    lastWheelAt.current = now;
    stepMonths(deltaY > 0 ? 1 : -1);
  };

  return { month, openDate, slide, showMonth, stepMonths, wheelMonths };
}
