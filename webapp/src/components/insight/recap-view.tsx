import { seasonOfMonth, type MonthRecap } from '@journey/backend/shared';
import Link from 'next/link';

import { FlowerLink } from '@/components/delight/mood-garden';
import { JournalPage } from '@/components/journal/journal-page';
import { TagChips } from '@/components/journal/tags';
import { FlowerRow } from '@/components/ui/felt-flower';
import { ChevronLeftIcon, ChevronRightIcon, ScrollIcon, SparkleIcon } from '@/components/ui/icons';
import { woodenClasses } from '@/components/ui/wooden-button';
import { formatMonthTitle } from '@/lib/calendar-grid';
import { formatShortDate } from '@/lib/format-date';

import { RecapSummary } from './recap-summary';

/**
 * The "Month in review" spread (plan §3.9), in the journal's own cover: the last page of each
 * month in the book. While the month is on it's a live "December so far…". Left: the month in
 * flowers, numbers and a mood line; right: what stood out, and an optional AI note.
 */
export function RecapView({
  recap,
  hemisphere,
}: {
  recap: MonthRecap;
  hemisphere: 'northern' | 'southern';
}) {
  const name = formatMonthTitle(recap.month).split(' ')[0];
  const title = recap.current ? `${name} so far…` : `${name} in review`;
  const season = seasonOfMonth(Number(recap.month.slice(5, 7)), hemisphere);
  const days = new Map(recap.flowers.map((f) => [Number(f.date.slice(8, 10)), f]));

  return (
    <div className="px-frame m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col bg-walnut [--hi:#8e5a33] [--lo:#3f2614]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-2.5 py-2">
        <span />
        <nav aria-label="Journal pages" className="flex items-center gap-2">
          <NavLink
            href={recap.lastDate ? `/journal/${recap.lastDate}` : null}
            label={
              recap.lastDate
                ? `Last day of ${name}: ${formatShortDate(recap.lastDate, recap.today)}`
                : ''
            }
            icon={<ChevronLeftIcon />}
          />
          <div className="px-frame px-frame-sm m-1 flex min-w-[300px] flex-col items-center bg-paper px-4 py-1 [--drop:transparent]">
            <h1 className="flex items-center gap-2 font-display text-xl leading-tight font-bold text-ink">
              <ScrollIcon /> {title}
            </h1>
            <p className="text-[11px] leading-tight font-bold tracking-[0.14em] text-ink-soft uppercase">
              {formatMonthTitle(recap.month)} · month in review
            </p>
          </div>
          <NavLink
            href={recap.nextDate ? `/journal/${recap.nextDate}` : null}
            label={
              recap.nextDate
                ? `Next written day: ${formatShortDate(recap.nextDate, recap.today)}`
                : ''
            }
            icon={<ChevronRightIcon />}
          />
        </nav>
        <div className="justify-self-end">
          <Link
            data-sound="tick"
            href={`/journal/${recap.today}`}
            className="px-frame px-frame-sm m-1 block bg-felt-rose px-3 py-1 font-display text-sm font-bold text-ink [--drop:transparent] hover:brightness-105"
          >
            Today
          </Link>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-1 px-2.5 pb-2.5">
        <div className="flex min-h-0 flex-col">
          <JournalPage side="left" title="The month in flowers" icon={<ScrollIcon />}>
            {recap.daysWritten === 0 ? (
              <p className="mt-6 text-center font-hand text-2xl leading-snug text-ink-soft">
                Nothing written in {name} yet. Every day you write plants a flower here.
              </p>
            ) : (
              <>
                <ul
                  aria-label={`${name} garden`}
                  className={`grid h-[50px] items-end border-b-4 ${
                    season === 'winter' ? 'border-[#e6eef6]' : 'border-[#9fd47a]'
                  }`}
                  style={{ gridTemplateColumns: `repeat(${recap.daysInMonth}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: recap.daysInMonth }, (_, i) => {
                    const flower = days.get(i + 1);
                    return (
                      <li key={i} className="flex justify-center">
                        {flower ? <FlowerLink flower={flower} today={recap.today} /> : null}
                      </li>
                    );
                  })}
                </ul>
                <div aria-hidden="true" className="h-2.5 bg-[#7e5234]" />

                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <Stat label="days written" value={`${recap.daysWritten}`} />
                  <Stat label="gratitudes" value={`${recap.gratitudeCount}`} />
                  <Stat label="reframes" value={`${recap.reframeCount}`} />
                </dl>

                <div className="mt-4">
                  <p className="flex items-center justify-between text-xs font-bold tracking-[0.1em] text-ink-soft uppercase">
                    Mood across the month
                    {recap.averageMood !== null ? (
                      <span className="flex items-center gap-1 normal-case">
                        average <FlowerRow value={Math.round(recap.averageMood)} size={12} />
                        {recap.averageMood}
                      </span>
                    ) : null}
                  </p>
                  <MoodLine recap={recap} />
                </div>
              </>
            )}
          </JournalPage>
        </div>
        <div className="flex min-h-0 flex-col">
          <JournalPage side="right" title="What stood out" icon={<SparkleIcon />}>
            <div className="flex flex-col gap-4">
              {recap.themes.length > 0 ? (
                <section>
                  <Heading>Gratitude themes</Heading>
                  <p className="font-hand text-2xl leading-tight">
                    {recap.themes.map((t, i) => (
                      <span key={t}>
                        {i > 0 ? <span className="text-ink-soft"> · </span> : null}
                        {t}
                      </span>
                    ))}
                  </p>
                </section>
              ) : null}
              {recap.topTags.length > 0 ? (
                <section>
                  <Heading>Top tags</Heading>
                  <TagChips tags={recap.topTags.map((t) => t.name)} />
                </section>
              ) : null}
              {recap.reframeCount > 0 ? (
                <section>
                  <Heading>Reframes</Heading>
                  <p className="font-hand text-xl leading-tight">
                    {recap.completeReframes} of {recap.reframeCount} finished
                    {recap.averageLift !== null
                      ? ` · mood lifted ${recap.averageLift >= 0 ? '+' : ''}${recap.averageLift} on average`
                      : ''}
                  </p>
                  {recap.topTraps.length > 0 ? (
                    <p className="mt-1 font-hand text-lg leading-tight text-ink-soft">
                      Traps you noticed:{' '}
                      {recap.topTraps.map((t) => `${t.name} (${t.count}×)`).join(', ')}{' '}
                      <Link
                        href="/insights"
                        data-sound="tick"
                        className="text-meadow hover:underline"
                      >
                        insights →
                      </Link>
                    </p>
                  ) : null}
                </section>
              ) : null}
              <RecapSummary
                month={recap.month}
                summary={recap.summary}
                hasEntries={recap.entryCount > 0}
              />
            </div>
          </JournalPage>
        </div>
      </div>
    </div>
  );
}

function NavLink({
  href,
  label,
  icon,
}: {
  href: string | null;
  label: string;
  icon: React.ReactNode;
}) {
  if (!href) {
    return (
      <span
        aria-hidden="true"
        className={`${woodenClasses({ shape: 'round', size: 'sm' })} pointer-events-none opacity-35`}
      >
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={href}
      data-sound="wood"
      aria-label={label}
      title={label}
      className={woodenClasses({ shape: 'round', size: 'sm' })}
    >
      {icon}
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-frame px-frame-sm m-1 bg-paper py-1.5">
      <dd className="font-display text-2xl font-bold text-ink">{value}</dd>
      <dt className="text-[11px] font-bold tracking-[0.1em] text-ink-soft uppercase">{label}</dt>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-1 text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">{children}</h3>
  );
}

/** A stepped pixel line of the day moods (0–5) across the month. */
function MoodLine({ recap }: { recap: MonthRecap }) {
  const w = recap.daysInMonth * 6;
  const h = 40;
  const y = (mood: number) => Math.round(h - 4 - mood * 6.4);
  const x = (day: number) => day * 6 - 3;
  const points = recap.moodLine;
  if (points.length === 0) {
    return <p className="font-hand text-lg text-ink-soft">No moods rated this month.</p>;
  }
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="mt-1 h-20 w-full"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Day moods: ${points.map((p) => `${p.day}: ${p.mood}`).join(', ')}`}
      preserveAspectRatio="none"
    >
      {[0, 2.5, 5].map((m) => (
        <rect key={m} x={0} y={y(m)} width={w} height={0.5} fill="#e3d6bc" />
      ))}
      {points.slice(1).map((p, i) => {
        const a = points[i]!;
        return (
          <line
            key={p.day}
            x1={x(a.day)}
            y1={y(a.mood)}
            x2={x(p.day)}
            y2={y(p.mood)}
            stroke="#a86b3c"
            strokeWidth={1.2}
            shapeRendering="auto"
          />
        );
      })}
      {points.map((p) => (
        <rect
          key={p.day}
          x={x(p.day) - 1.5}
          y={y(p.mood) - 1.5}
          width={3}
          height={3}
          fill="#e58c8a"
        />
      ))}
    </svg>
  );
}
