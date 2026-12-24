import type { AiStatus } from '@journey/backend/shared';
import { useState } from 'react';

import { EYEBROW } from '@/components/ui/text-styles';
import { countNoun } from '@/lib/count-noun';

const numberFormat = new Intl.NumberFormat('en-US');

export function UsageSection({
  usage,
  monthlyTokenCap,
  pending,
  onSaveCap,
}: {
  usage: AiStatus['usage'];
  monthlyTokenCap: number | null;
  pending: boolean;
  onSaveCap: (tokens: number | null) => void;
}) {
  const savedCap = monthlyTokenCap?.toString() ?? '';
  const [cap, setCap] = useState(savedCap);
  const used = usage.inputTokens + usage.outputTokens;

  return (
    <section aria-labelledby="usage-heading" className="flex flex-col gap-2">
      <h2 id="usage-heading" className="font-display text-xl font-bold text-meadow">
        Cloud usage this month
      </h2>
      <p className="font-display text-base leading-snug">
        {numberFormat.format(used)} tokens · {countNoun(usage.requests, 'request', 'requests')}
        <span className="text-ink-soft">
          {' '}
          ({numberFormat.format(usage.inputTokens)} in, {numberFormat.format(usage.outputTokens)}{' '}
          out). Local models aren’t counted.
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="token-cap" className={EYEBROW}>
          Monthly cap (tokens)
        </label>
        <input
          id="token-cap"
          inputMode="numeric"
          value={cap}
          onChange={(e) => setCap(e.target.value.replace(/[^0-9]/g, ''))}
          placeholder="No cap"
          className="px-field w-[160px] px-3 py-1 font-display text-base"
        />
        <button
          type="button"
          data-sound="tick"
          disabled={pending || cap === savedCap}
          onClick={() => onSaveCap(cap ? Number(cap) : null)}
          className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
        >
          Save cap
        </button>
      </div>
    </section>
  );
}
