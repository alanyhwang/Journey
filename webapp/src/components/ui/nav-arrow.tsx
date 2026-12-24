import Link from 'next/link';

import { ChevronLeftIcon, ChevronRightIcon } from './icons';
import { woodenClasses } from './wooden-button';

const CLASSES = woodenClasses({ shape: 'round', size: 'sm' });

export interface NavDestination {
  href: string;
  label: string;
  title?: string;
}

export function NavArrow({
  direction,
  to,
}: {
  direction: 'previous' | 'next';
  to: NavDestination | null;
}) {
  const icon = direction === 'previous' ? <ChevronLeftIcon /> : <ChevronRightIcon />;
  if (!to) {
    return (
      <span aria-hidden="true" className={`${CLASSES} pointer-events-none opacity-35`}>
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={to.href}
      data-sound="wood"
      aria-label={to.label}
      title={to.title ?? to.label}
      className={CLASSES}
    >
      {icon}
    </Link>
  );
}
