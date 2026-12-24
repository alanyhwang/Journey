import type { MonthRecap } from '@journey/backend/shared';

const DAY_WIDTH = 6;
const HEIGHT = 40;
const BASELINE = HEIGHT - 4;
const MOOD_STEP = 6.4;
const GUIDE_MOODS = [0, 2.5, 5];

const xOfDay = (day: number) => day * DAY_WIDTH - DAY_WIDTH / 2;
const yOfMood = (mood: number) => Math.round(BASELINE - mood * MOOD_STEP);

export function MoodLine({
  points,
  daysInMonth,
}: {
  points: MonthRecap['moodLine'];
  daysInMonth: number;
}) {
  if (points.length === 0) {
    return <p className="font-hand text-lg text-ink-soft">No moods rated this month.</p>;
  }
  const width = daysInMonth * DAY_WIDTH;
  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      className="mt-1 h-20 w-full"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Day moods: ${points.map((p) => `${p.day}: ${p.mood}`).join(', ')}`}
      preserveAspectRatio="none"
    >
      {GUIDE_MOODS.map((m) => (
        <rect key={m} x={0} y={yOfMood(m)} width={width} height={0.5} fill="#e3d6bc" />
      ))}
      {points.slice(1).map((p, i) => {
        const previous = points[i]!;
        return (
          <line
            key={p.day}
            x1={xOfDay(previous.day)}
            y1={yOfMood(previous.mood)}
            x2={xOfDay(p.day)}
            y2={yOfMood(p.mood)}
            stroke="#a86b3c"
            strokeWidth={1.2}
            shapeRendering="auto"
          />
        );
      })}
      {points.map((p) => (
        <rect
          key={p.day}
          x={xOfDay(p.day) - 1.5}
          y={yOfMood(p.mood) - 1.5}
          width={3}
          height={3}
          fill="#e58c8a"
        />
      ))}
    </svg>
  );
}
