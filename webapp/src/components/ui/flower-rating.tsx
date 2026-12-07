'use client';

import { useId, useState } from 'react';

import { FeltFlower } from './felt-flower';

/**
 * Felted-flower mood rating (plan §3.4). Click a flower to rate 1–5; click the same flower
 * again to clear. With `name`, a hidden input carries the value ('' when unrated) in forms.
 */
export function FlowerRating({
  label,
  name,
  defaultValue = null,
  onChange,
  size = 40,
}: {
  label: string;
  name?: string;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  size?: number;
}) {
  const [value, setValue] = useState<number | null>(defaultValue);
  const labelId = useId();

  const pick = (n: number) => {
    const next = value === n ? null : n;
    setValue(next);
    onChange?.(next);
  };

  return (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="font-hand text-lg">
        {label}
      </span>
      <div role="group" aria-labelledby={labelId} className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            data-sound="pop"
            key={n}
            type="button"
            aria-label={`${n} ${n === 1 ? 'flower' : 'flowers'}`}
            aria-pressed={value === n}
            onClick={() => pick(n)}
            className="cursor-pointer rounded-full transition-transform duration-150 hover:scale-110 active:scale-95"
          >
            <FeltFlower on={value !== null && n <= value} size={size} />
          </button>
        ))}
        <span className="ml-2 text-sm font-bold text-ink-soft" aria-live="polite">
          {value === null ? 'Not rated' : `${value} of 5`}
        </span>
      </div>
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
    </div>
  );
}
