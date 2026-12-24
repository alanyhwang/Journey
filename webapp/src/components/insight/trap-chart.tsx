import type { TrapInsight } from '@journey/backend/shared';

const MIN_BAR_PERCENT = 6;

export function TrapChart({ traps }: { traps: TrapInsight[] }) {
  const highestCount = Math.max(1, ...traps.map((t) => t.count));
  const barWidth = (count: number) => `${Math.max(MIN_BAR_PERCENT, (count / highestCount) * 100)}%`;

  return (
    <section aria-labelledby="traps-chart">
      <h2 id="traps-chart" className="font-display text-lg font-bold">
        The traps you notice most
      </h2>
      <ul className="mt-2 flex flex-col gap-1.5">
        {traps.map((t) => (
          <li key={t.id} className="grid grid-cols-[200px_1fr_2.5rem] items-center gap-3">
            <a
              href={`#trap-${t.id}`}
              className="truncate font-display text-sm font-bold hover:underline"
            >
              {t.name}
            </a>
            <span
              aria-hidden="true"
              className="h-4 bg-[repeating-linear-gradient(90deg,#a888ba_0_10px,#7a5a8c_10px_12px)] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)]"
              style={{ width: barWidth(t.count) }}
            />
            <span className="font-display text-sm font-bold text-ink-soft">{t.count}×</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
