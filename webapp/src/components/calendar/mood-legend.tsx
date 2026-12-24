import { FeltFlower } from '@/components/ui/felt-flower';
import { moodColor } from '@/lib/calendar-grid';

export function MoodLegend() {
  const steps: (number | null)[] = [1, 2, 3, 4, 5, null];
  return (
    <div className="mt-2 flex items-center justify-between border-t-2 border-dashed border-[#e3d6bc] pt-2 text-xs font-bold text-ink-soft">
      <span>Mood</span>
      {steps.map((m) => (
        <span key={String(m)} className="flex items-center gap-0.5">
          <FeltFlower on size={14} color={moodColor(m)} />
          {m ?? '–'}
        </span>
      ))}
    </div>
  );
}
