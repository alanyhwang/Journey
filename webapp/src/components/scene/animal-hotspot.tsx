import type { CSSProperties } from 'react';

import type { AnimalSpec } from '@/lib/scene/animals';

import { PixelHeart } from './pixel-heart';
import type { FloatingHeart } from './use-animal-care';

export function AnimalHotspot({
  animal,
  hearts,
  interactive,
  style,
  onPet,
  onStroke,
}: {
  animal: AnimalSpec;
  hearts: FloatingHeart[];
  interactive: boolean;
  style: CSSProperties;
  onPet: () => void;
  onStroke: (x: number) => void;
}) {
  return (
    <button
      type="button"
      data-animal={animal.kind}
      aria-label={`Pet the ${animal.label.toLowerCase()}`}
      tabIndex={interactive ? 0 : -1}
      disabled={!interactive}
      onClick={onPet}
      onPointerMove={(e) => {
        if (e.pointerType !== 'touch') onStroke(e.clientX);
      }}
      className="pixel-hotspot"
      style={style}
    >
      {hearts
        .filter((heart) => heart.kind === animal.kind)
        .map((heart) => (
          <PixelHeart key={heart.id} />
        ))}
    </button>
  );
}
