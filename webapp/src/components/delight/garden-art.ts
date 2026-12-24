import type { GardenFlower } from '@journey/backend/shared';

import type { Season } from '@/lib/season';

export const FLOWERS: Record<GardenFlower['kind'], string[]> = {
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

export const BED_STYLE: Record<Season, { soil: string; top: string; label: string }> = {
  winter: { soil: 'bg-[#8a6a52]', top: 'bg-[#f4f8fc]', label: 'snow-dusted' },
  spring: { soil: 'bg-[#8a5a3a]', top: 'bg-[#9fd47a]', label: 'blossoming' },
  summer: { soil: 'bg-[#7e5234]', top: 'bg-[#6fae5b]', label: 'sunny' },
  autumn: { soil: 'bg-[#7a4b2e]', top: 'bg-[#c9a24a]', label: 'golden' },
};

const FLOWER_SCALES = { sad: 3, middling: 4, happy: 5 };

export function flowerScale(mood: number | null): number {
  if (mood === null) return FLOWER_SCALES.middling;
  if (mood >= 4) return FLOWER_SCALES.happy;
  return mood >= 2 ? FLOWER_SCALES.middling : FLOWER_SCALES.sad;
}
