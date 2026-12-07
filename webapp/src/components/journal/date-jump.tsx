'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * "Go to date" — the interim way to backfill past days until the calendar arrives (phase 2).
 * Future dates are blocked by `max` here and by the server regardless.
 */
export function DateJump({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const [value, setValue] = useState(date);

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (value && value <= today) router.push(`/journal/${value}`);
      }}
    >
      <label className="flex items-center gap-2 text-sm font-bold text-ink-soft">
        Go to
        <input
          type="date"
          value={value}
          max={today}
          required
          onChange={(e) => setValue(e.target.value)}
          className="rounded-lg border-2 border-[#cdbd9c] bg-page px-2 py-1 font-sans text-base text-ink focus:border-meadow focus:outline-none"
        />
      </label>
      <button
        type="submit"
        className="cursor-pointer rounded-full bg-leaf-shadow px-3 py-1.5 text-sm font-bold text-[#2e5e2a] hover:bg-[#c5e2ad]"
      >
        Open
      </button>
    </form>
  );
}
