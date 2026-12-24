import { seasonOfMonth, type GardenFlower, type GardenView } from '@journey/backend/shared';
import Link from 'next/link';

import { PixelArt } from '@/components/ui/pixel-art';
import { formatMonthTitle, moodColor } from '@/lib/calendar-grid';
import { formatShortDate } from '@/lib/format-date';
import type { Hemisphere } from '@/lib/season';

import { FlowerTip } from './flower-tip';
import { BED_STYLE, FLOWERS, flowerScale } from './garden-art';

export function MoodGarden({ garden, hemisphere }: { garden: GardenView; hemisphere: Hemisphere }) {
  return (
    <div className="px-frame m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col bg-[#5b7f3a] [--hi:#8cbf5e] [--lo:#3e5c25]">
      <header className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <GateIcon />
          <div>
            <h1 className="font-display text-2xl font-bold text-cream [text-shadow:2px_2px_0_#2e4a1c]">
              Mood garden
            </h1>
            <p className="font-display text-xs tracking-[0.12em] text-[#e6f2d8] uppercase">
              {garden.totalFlowers === 1
                ? '1 flower so far'
                : `${garden.totalFlowers} flowers so far`}{' '}
              · it only ever grows
            </p>
          </div>
        </div>
        <Link
          href={`/journal/${garden.today}`}
          data-sound="tick"
          className="px-frame px-frame-sm px-btn m-1 px-3 py-1 font-display text-sm font-bold"
        >
          ← Back to the journal
        </Link>
      </header>

      <div className="wood-scroll mx-2.5 mb-2.5 min-h-0 flex-1 bg-[#eaf3dc] px-4 py-4">
        {garden.beds.length === 0 ? (
          <p className="mt-10 text-center font-hand text-2xl leading-snug text-ink-soft">
            Your garden is waiting. Every day you write plants a flower here.
          </p>
        ) : (
          <ol className="flex flex-col gap-6">
            {garden.beds.map((bed) => (
              <GardenBed key={bed.month} bed={bed} today={garden.today} hemisphere={hemisphere} />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function GardenBed({
  bed,
  today,
  hemisphere,
}: {
  bed: GardenView['beds'][number];
  today: string;
  hemisphere: Hemisphere;
}) {
  const style = BED_STYLE[seasonOfMonth(Number(bed.month.slice(5, 7)), hemisphere)];
  const flowerOnDay = new Map(bed.flowers.map((f) => [Number(f.date.slice(8, 10)), f]));
  return (
    <li aria-label={`${formatMonthTitle(bed.month)} bed`}>
      <h2 className="mb-1 flex items-baseline gap-2 font-display text-lg font-bold text-ink">
        {formatMonthTitle(bed.month)}
        <span className="text-xs font-normal tracking-[0.1em] text-ink-soft uppercase">
          {bed.flowers.length === 0
            ? 'resting'
            : `${bed.flowers.length} ${bed.flowers.length === 1 ? 'flower' : 'flowers'} · ${style.label}`}
        </span>
      </h2>
      <div className="relative">
        <ul className="grid h-[60px] grid-cols-[repeat(31,minmax(0,1fr))] items-end">
          {Array.from({ length: 31 }, (_, i) => {
            const flower = flowerOnDay.get(i + 1);
            return (
              <li key={i} className="flex justify-center">
                {flower ? <FlowerLink flower={flower} today={today} /> : null}
              </li>
            );
          })}
        </ul>
        <div aria-hidden="true" className={`h-1.5 ${style.top}`} />
        <div
          aria-hidden="true"
          className={`h-3 ${style.soil} bg-[repeating-linear-gradient(90deg,transparent_0_9px,rgb(0_0_0/0.12)_9px_12px)]`}
        />
      </div>
    </li>
  );
}

export function FlowerLink({ flower, today }: { flower: GardenFlower; today: string }) {
  const color = moodColor(flower.mood);
  const label = `${formatShortDate(flower.date, today)}: ${flower.firstLine}`;
  return (
    <FlowerTip title={formatShortDate(flower.date, today)} text={flower.firstLine}>
      <Link
        href={`/journal/${flower.date}`}
        data-sound="tick"
        data-flower={flower.kind}
        aria-label={label}
        className="group relative flex justify-center focus-visible:outline-3 focus-visible:outline-meadow"
      >
        <PixelArt
          grid={FLOWERS[flower.kind]}
          scale={flowerScale(flower.mood)}
          colors={{
            y: '#F6C744',
            b: '#8A5A2B',
            g: '#4F9A47',
            l: '#8CC152',
            p: flower.mood === null ? '#FFFFFF' : color,
            o: '#F6A13C',
          }}
          className="garden-sway origin-bottom transition-transform group-hover:-translate-y-0.5"
        />
      </Link>
    </FlowerTip>
  );
}

export function GateIcon({ scale = 3 }: { scale?: number }) {
  return (
    <PixelArt
      scale={scale}
      colors={{ k: '#3A2A1E', w: '#F2DEC2', g: '#8CC152' }}
      grid={[
        '.k.....k.',
        'kwk...kwk',
        'kwkkkkkwk',
        'kwkwkwkwk',
        'kwkkkkkwk',
        'kwkwkwkwk',
        'kwkkkkkwk',
        'gwgggggwg',
      ]}
    />
  );
}
