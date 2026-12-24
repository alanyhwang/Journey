import type { CSSProperties } from 'react';

import { PixelArt } from '@/components/ui/pixel-art';
import { TOYS, type ToyKind } from '@/lib/pixel/props';
import { TOY_RULES } from '@/lib/scene/play';

import { useEscapeKey } from './use-escape-key';
import { useToyFling, type ToyHandlers } from './use-toy-fling';

export function ToyBasket({
  toys,
  style,
  onClose,
  ...handlers
}: ToyHandlers & {
  toys: ToyKind[];
  style: CSSProperties;
  onClose: () => void;
}) {
  const flingProps = useToyFling(handlers);
  useEscapeKey(onClose);

  return (
    <div
      role="dialog"
      aria-label="Toy basket"
      className="px-frame pointer-events-auto fixed z-40 m-1 flex flex-col gap-2 bg-paper p-3"
      style={style}
    >
      <p className="font-display text-sm font-bold text-ink">Drag a toy into the meadow</p>
      <ul className="flex gap-2">
        {toys.map((toy) => (
          <li key={toy}>
            <button
              type="button"
              data-toy={toy}
              aria-label={`${TOY_RULES[toy].label}: drag it into the meadow, or press to toss it`}
              title={TOY_RULES[toy].label}
              className="px-frame px-frame-sm px-btn m-1 flex size-14 cursor-grab touch-none flex-col items-center justify-center gap-0.5 active:cursor-grabbing"
              {...flingProps(toy)}
            >
              <PixelArt grid={TOYS[toy].grid} colors={TOYS[toy].colors} scale={5} />
            </button>
          </li>
        ))}
      </ul>
      <p className="font-hand text-lg leading-tight text-ink-soft">
        Stroke a cat back and forth, or shake the big tree.
      </p>
    </div>
  );
}
