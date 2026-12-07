import { PixelArt } from './pixel-art';

/**
 * A pixel flower for mood ratings and calendar markers (was "felted flower").
 * `on` = coloured, otherwise the unrated beige. `size` is the rendered width in px.
 */
const FLOWER = [
  '..kpkpk..',
  '.kpppppk.',
  'kppqcqppk',
  'kppcycppk',
  'kppqcqppk',
  '.kpppppk.',
  '..kpkpk..',
];

export function FeltFlower({
  on,
  size = 27,
  color = '#E58C8A',
}: {
  on: boolean;
  size?: number;
  /** Kept for compatibility; pixel flowers are never fuzzed. */
  felt?: boolean;
  color?: string;
}) {
  const scale = Math.max(1, Math.round(size / 9));
  return (
    <PixelArt
      grid={FLOWER}
      scale={scale}
      colors={
        on
          ? { k: '#3A2A1E', p: color, q: color, c: '#F6C744', y: '#FFF4C2' }
          : { k: '#B9AA8E', p: '#E6DCC6', q: '#E6DCC6', c: '#D4C7AA', y: '#D4C7AA' }
      }
    />
  );
}

/** Read-only row of small flowers, e.g. on entry cards. */
export function FlowerRow({ value, size = 18 }: { value: number | null; size?: number }) {
  if (value === null) return null;
  return (
    <span role="img" aria-label={`Mood ${value} of 5 flowers`} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <FeltFlower key={n} on={n <= value} size={size} />
      ))}
    </span>
  );
}
