import { hexToRgb, type PixelBuffer, type Rgb } from './buffer';

export type PropGrid = readonly string[];

export const JAR: PropGrid = [
  '...kkkkkkk...',
  '...kdldldk...',
  '..kkkkkkkkk..',
  '.kgggggggggk.',
  'kwgggyggggggk',
  'kwggyyyggyggk',
  'kwgggyggyyygk',
  'kggggggggyggk',
  'kggyggggggggk',
  'kgyyyggggyggk',
  'kggygggggggbk',
  '.kbggggggbbk.',
  '..kkkkkkkkk..',
];
export const JAR_COLORS: Record<string, string> = {
  k: '#3A2A1E',
  d: '#B07A3A',
  l: '#E0A82E',
  g: '#FFF4C2',
  y: '#F6C744',
  w: '#FFFFFF',
  b: '#E8D79A',
};

export const BASKET: PropGrid = [
  '....rrr.......',
  '...rrwrr..kk..',
  '...rrrrr.k..k.',
  'kkkkkkkkkkkkkk',
  'kaoaoaoaoaoaok',
  'koaoaoaoaoaoak',
  'kaoaoaoaoaoaok',
  '.koaoaoaoaoak.',
  '..kkkkkkkkkk..',
];
export const BASKET_COLORS: Record<string, string> = {
  k: '#5A361D',
  a: '#C98A55',
  o: '#A86B3C',
  r: '#E5726E',
  w: '#FFFFFF',
};

export type ToyKind = 'ball' | 'snowball' | 'acorn' | 'carrot' | 'feather' | 'seed';

export const TOYS: Record<ToyKind, { grid: PropGrid; colors: Record<string, string> }> = {
  ball: {
    grid: ['.kkk.', 'krrwk', 'krrrk', 'kryrk', '.kkk.'],
    colors: { k: '#3A2A1E', r: '#E5726E', w: '#FFFFFF', y: '#F6C744' },
  },
  snowball: {
    grid: ['.kkk.', 'kwwwk', 'kwwbk', 'kwbbk', '.kkk.'],
    colors: { k: '#8AA6C1', w: '#FFFFFF', b: '#D6E4F0' },
  },
  acorn: {
    grid: ['..k..', '.kkk.', 'kbdbk', '.kak.', '..k..'],
    colors: { k: '#3A2A1E', b: '#7A5232', d: '#5C3B22', a: '#C7843A' },
  },
  carrot: {
    grid: ['.g.g.', '..g..', '.kok.', '.kok.', '..k..'],
    colors: { k: '#B5541F', o: '#F08A3C', g: '#6FAE5B' },
  },
  feather: {
    grid: ['...pp', '..ppk', '.ppk.', 'ppk..', 'k....'],
    colors: { p: '#E58C9A', k: '#8A6A4F' },
  },
  seed: {
    grid: ['y.y', '.y.', 'y.y'],
    colors: { y: '#D9B36A' },
  },
};

const rgbCache = new Map<string, Rgb>();
const rgb = (hex: string) => {
  let c = rgbCache.get(hex);
  if (!c) {
    c = hexToRgb(hex);
    rgbCache.set(hex, c);
  }
  return c;
};

export function drawProp(
  buf: PixelBuffer,
  grid: PropGrid,
  colors: Record<string, string>,
  x: number,
  bottom: number,
  recolor?: (ch: string, i: number, j: number) => string | null,
): void {
  const w = Math.max(...grid.map((r) => r.length));
  const left = Math.round(x - w / 2);
  const top = Math.round(bottom - grid.length);
  grid.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i] as string;
      if (ch === '.') continue;
      const hex = recolor?.(ch, i, j) ?? colors[ch];
      if (hex) buf.set(left + i, top + j, rgb(hex));
    }
  });
}

export function propSize(grid: PropGrid): { w: number; h: number } {
  return { w: Math.max(...grid.map((r) => r.length)), h: grid.length };
}

export const JAR_SPOT = { x: 338, y: 206 };
export const BASKET_SPOT = { x: 40, y: 219 };
