import { useState } from 'react';

const TIP_WIDTH = 224;
const TIP_HEIGHT = 90;
const GAP = 8;

type TipSpot = { left: number } & ({ top: number } | { bottom: number });

function spotBeside(target: DOMRect): TipSpot {
  const centered = target.left + target.width / 2 - TIP_WIDTH / 2;
  const left = Math.min(window.innerWidth - TIP_WIDTH - GAP, Math.max(GAP, centered));
  const fitsBelow = window.innerHeight - target.bottom > TIP_HEIGHT;
  return fitsBelow
    ? { left, top: target.bottom + GAP }
    : { left, bottom: window.innerHeight - target.top + GAP };
}

export function useTipSpot() {
  const [spot, setSpot] = useState<TipSpot | null>(null);
  return {
    spot,
    showBeside: (el: Element) => setSpot(spotBeside(el.getBoundingClientRect())),
    hide: () => setSpot(null),
  };
}
