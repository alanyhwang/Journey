'use client';

import { createPortal } from 'react-dom';

import { useTipSpot } from './use-tip-spot';

export function FlowerTip({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  const { spot, showBeside, hide } = useTipSpot();

  return (
    <span
      className="flex justify-center"
      onPointerEnter={(e) => showBeside(e.currentTarget)}
      onPointerLeave={hide}
      onFocus={(e) => showBeside(e.target)}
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
