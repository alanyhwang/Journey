'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';

/** Tooltip width (w-56) and the gap kept from the flower and the window edges. */
const WIDTH = 224;
const GAP = 8;
const ROOM_BELOW = 90;

type Spot = { left: number; top?: number; bottom?: number };

/**
 * The hover / focus note for a garden flower. It's drawn at the page level (a portal), not
 * inside the garden's scrolling box, so flowers near the edges don't get their note clipped;
 * it stays inside the window and flips above the flower when there's no room below.
 */
export function FlowerTip({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  /** The flower link. */
  children: React.ReactNode;
}) {
  const [spot, setSpot] = useState<Spot | null>(null);

  const show = (el: Element) => {
    const r = el.getBoundingClientRect();
    const left = Math.min(
      window.innerWidth - WIDTH - GAP,
      Math.max(GAP, r.left + r.width / 2 - WIDTH / 2),
    );
    setSpot(
      window.innerHeight - r.bottom > ROOM_BELOW
        ? { left, top: r.bottom + GAP }
        : { left, bottom: window.innerHeight - r.top + GAP },
    );
  };
  const hide = () => setSpot(null);

  return (
    <span
      className="flex justify-center"
      onPointerEnter={(e) => show(e.currentTarget)}
      onPointerLeave={hide}
      onFocus={(e) => show(e.target)}
      onBlur={hide}
    >
      {children}
      {spot
        ? createPortal(
            <span
              role="tooltip"
              className="px-frame px-frame-sm pointer-events-none fixed z-50 m-1 block w-56 bg-paper px-2.5 py-1.5 text-left"
              style={spot}
            >
              <span className="block font-display text-xs font-bold text-ink">{title}</span>
              <span className="block font-hand text-lg leading-tight text-ink-soft">{text}</span>
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
