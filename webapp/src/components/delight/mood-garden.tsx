import { seasonOfMonth, type GardenFlower, type GardenView } from '@journey/backend/shared';
import Link from 'next/link';

import { PixelArt } from '@/components/ui/pixel-art';

import { FlowerTip } from './flower-tip';
import { formatMonthTitle, moodColor } from '@/lib/calendar-grid';
import { formatShortDate } from '@/lib/format-date';

/**
 * The mood garden (plan §3.7): one bed per month, drawn in its season, with a flower for every
 * written day at its place in the month. Gratitude days grow daisies (petals in the day's mood
 * colour) or, on the happiest days, sunflowers; reframe days grow a sprout that blooms once a
 * reframe is finished. Happier days grow taller. Nothing ever wilts.
 */

const FLOWERS: Record<GardenFlower['kind'], string[]> = {
  sunflower: [
    '.y.y.y.',
    'yyyyyyy',
    'yybbbyy',
    'yybbbyy',
    'yyyyyyy',
    '.y.g.y.',
    '..gg...',
    '...g.gg',
    '...gg..',
    '...g...',
  ],
  daisy: [
    '.......',
    '.p.p.p.',
    '..ppp..',
    'pppyppp',
    '..ppp..',
    '.p.g.p.',
    '..gg...',
    '...g.g.',
    '...gg..',
    '...g...',
  ],
  sprout: [
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.ll.ll.',
    '..lgl..',
    '...g...',
    '...g...',
    '...g...',
  ],
  bloom: [
    '.......',
    '.o.o.o.',
    '.ooooo.',
    '.ooyoo.',
    '..ooo..',
    '...g...',
    '.gg.g..',
    '...g.gg',
    '...gg..',
    '...g...',
  ],
};

const BED_STYLE: Record<string, { soil: string; top: string; label: string }> = {
  winter: { soil: 'bg-[#8a6a52]', top: 'bg-[#f4f8fc]', label: 'snow-dusted' },
  spring: { soil: 'bg-[#8a5a3a]', top: 'bg-[#9fd47a]', label: 'blossoming' },
  summer: { soil: 'bg-[#7e5234]', top: 'bg-[#6fae5b]', label: 'sunny' },
  autumn: { soil: 'bg-[#7a4b2e]', top: 'bg-[#c9a24a]', label: 'golden' },
};

/** Taller, bigger flowers for happier days; unrated days are middling. */
const scaleFor = (mood: number | null) => (mood === null ? 4 : mood >= 4 ? 5 : mood >= 2 ? 4 : 3);

export function MoodGarden({
  garden,
  hemisphere,
}: {
  garden: GardenView;
  hemisphere: 'northern' | 'southern';
}) {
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
            {garden.beds.map((bed) => {
              const season = seasonOfMonth(Number(bed.month.slice(5, 7)), hemisphere);
              const style = BED_STYLE[season]!;
              const days = new Map(bed.flowers.map((f) => [Number(f.date.slice(8, 10)), f]));
              return (
                <li key={bed.month} aria-label={`${formatMonthTitle(bed.month)} bed`}>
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
                        const flower = days.get(i + 1);
                        return (
                          <li key={i} className="flex justify-center">
                            {flower ? <FlowerLink flower={flower} today={garden.today} /> : null}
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
            })}
          </ol>
        )}
      </div>
    </div>
  );
}

/** One garden flower: a link to its day, with a hover note. */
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
          scale={scaleFor(flower.mood)}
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

/** A little garden gate. */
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
