/** Small inline stroke icons in ink colour. Decorative unless given a label by the parent. */
type IconProps = { className?: string; size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
});

export function PlusIcon({ className, size = 24 }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={3.5} className={className}>
      <path d="M12 4v16M4 12h16" />
    </svg>
  );
}

export function PencilIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 20l1-5L16 4l4 4L9 19l-5 1z" />
      <path d="M14 6l4 4" />
    </svg>
  );
}

export function TrashIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  );
}

export function ChevronLeftIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={3} className={className}>
      <path d="M15 4l-8 8 8 8" />
    </svg>
  );
}

export function ChevronRightIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={3} className={className}>
      <path d="M9 4l8 8-8 8" />
    </svg>
  );
}

export function CalendarIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

export function BookIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
      <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" />
    </svg>
  );
}

export function CloseIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={2.6} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** Coloured sun used for the gratitude page. */
export function SunIcon({ className, size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true" className={className}>
      <circle cx="11" cy="11" r="5" fill="#F6C744" stroke="#4A3527" strokeWidth="1.5" />
      <path
        d="M11 1.5v3 M11 17.5v3 M1.5 11h3 M17.5 11h3 M4.3 4.3l2.1 2.1 M15.6 15.6l2.1 2.1 M4.3 17.7l2.1-2.1 M15.6 6.4l2.1-2.1"
        stroke="#C98F12"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Raincloud → sun, used for the reframe page. */
export function CloudToSunIcon({ className }: { className?: string }) {
  return (
    <svg width="86" height="30" viewBox="0 0 120 40" aria-hidden="true" className={className}>
      <path
        d="M12 24 a8 8 0 0 1 2-15.5 a10.5 10.5 0 0 1 20 3 a6.5 6.5 0 0 1 1 12.5 Z"
        fill="#C9D6E0"
        stroke="#4A3527"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 29 l-2 5 M24 29 l-2 5 M32 29 l-2 5"
        stroke="#6FA0C8"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M46 22 C54 14 64 14 72 20"
        fill="none"
        stroke="#4A3527"
        strokeWidth="1.8"
        strokeDasharray="3 3"
        strokeLinecap="round"
      />
      <path
        d="M68 15 L73 20 L67 23"
        fill="none"
        stroke="#4A3527"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="98" cy="20" r="8.5" fill="#F6C744" stroke="#4A3527" strokeWidth="1.8" />
      <path
        d="M98 3v5 M98 32v5 M81 20h5 M110 20h5 M86 8l3.5 3.5 M106.5 28.5L110 32 M86 32l3.5-3.5 M106.5 11.5L110 8"
        stroke="#C98F12"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
