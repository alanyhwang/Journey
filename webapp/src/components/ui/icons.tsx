import { PixelArt, type Grid } from './pixel-art';

const MONO = { '#': 'currentColor' };

function icon(grid: Grid) {
  return function Icon({ className, scale = 2 }: { className?: string; scale?: number }) {
    return <PixelArt grid={grid} colors={MONO} scale={scale} className={className} />;
  };
}

export const PlusIcon = icon([
  '...###...',
  '...###...',
  '...###...',
  '#########',
  '#########',
  '#########',
  '...###...',
  '...###...',
  '...###...',
]);

export const ChevronLeftIcon = icon([
  '.....##',
  '....##.',
  '...##..',
  '..##...',
  '.##....',
  '..##...',
  '...##..',
  '....##.',
  '.....##',
]);

export const ChevronRightIcon = icon([
  '##.....',
  '.##....',
  '..##...',
  '...##..',
  '....##.',
  '...##..',
  '..##...',
  '.##....',
  '##.....',
]);

export const CloseIcon = icon([
  '##.....##',
  '###...###',
  '.###.###.',
  '..#####..',
  '...###...',
  '..#####..',
  '.###.###.',
  '###...###',
  '##.....##',
]);

export const PencilIcon = icon([
  '......##.',
  '.....####',
  '....#####',
  '...#####.',
  '..#####..',
  '.#####...',
  '#.###....',
  '##.#.....',
  '###......',
]);

export const TrashIcon = icon([
  '...###...',
  '#########',
  '.........',
  '.#######.',
  '.#.#.#.#.',
  '.#.#.#.#.',
  '.#.#.#.#.',
  '.#.#.#.#.',
  '.#######.',
]);

export const HomeIcon = icon([
  '....#....',
  '...###...',
  '..#####..',
  '.#######.',
  '#########',
  '.#.....#.',
  '.#.##..#.',
  '.#.##..#.',
  '.#######.',
]);

export const CloudIcon = icon([
  '...###....',
  '..#####...',
  '.#######..',
  '.########.',
  '##########',
  '##########',
  '.########.',
]);

export const SparkleIcon = icon([
  '...#...',
  '...#...',
  '..###..',
  '#######',
  '..###..',
  '...#...',
  '...#...',
]);

export const GripIcon = icon([
  '##..##',
  '##..##',
  '......',
  '##..##',
  '##..##',
  '......',
  '##..##',
  '##..##',
]);

export const LeafIcon = icon([
  '......###',
  '....#####',
  '...######',
  '..######.',
  '.#####.#.',
  '.####.#..',
  '.##.##...',
  '.#.#.....',
  '#........',
]);

const SUN_COLORS = { k: '#3A2A1E', y: '#F6C744', o: '#E0A82E', w: '#FFF4C2' };

export function SunIcon({ scale = 2, className }: { scale?: number; className?: string }) {
  return (
    <PixelArt
      scale={scale}
      className={className}
      colors={SUN_COLORS}
      grid={[
        '.....o.....',
        '.o...o...o.',
        '..o.....o..',
        '....kkk....',
        '...kwyyk...',
        'oo.kyyyk.oo',
        '...kyyyk...',
        '....kkk....',
        '..o.....o..',
        '.o...o...o.',
        '.....o.....',
      ]}
    />
  );
}

export function CloudToSunIcon({ scale = 2, className }: { scale?: number; className?: string }) {
  return (
    <PixelArt
      scale={scale}
      className={className}
      colors={{ ...SUN_COLORS, g: '#C9D6E0', b: '#6FA0C8', a: '#3A2A1E' }}
      grid={[
        '....kkk................o....',
        '..kkgggkk.............o.o...',
        '.kgggggggk...........okkko..',
        'kgggggggggk..a......okyyyko.',
        'kgggggggggk...a.....kwyyyyk.',
        '.kkkkkkkkk..aaaa....kyyyyyk.',
        '..b..b..b.....a.....okyyyko.',
        '.b..b..b.....a.......okkko..',
        '......................o.o...',
      ]}
    />
  );
}

export const StickerIcon = icon([
  '#######..',
  '#.....##.',
  '#.#.#.#.#',
  '#......##',
  '#.#...#.#',
  '#..###..#',
  '#.......#',
  '#.......#',
  '#########',
]);

export const EraserIcon = icon([
  '.....###.',
  '....#####',
  '...######',
  '..######.',
  '.#.####..',
  '#...##...',
  '#...#....',
  '.###.....',
  '.........',
]);

export const UndoIcon = icon([
  '..#......',
  '.##......',
  '#######..',
  '.##....#.',
  '..#.....#',
  '........#',
  '.......#.',
  '....###..',
]);

export const RedoIcon = icon([
  '......#..',
  '......##.',
  '..#######',
  '.#....##.',
  '#.....#..',
  '#........',
  '.#.......',
  '..###....',
]);

export const TurnLeftIcon = icon([
  '...####..',
  '..#....#.',
  '.#......#',
  '#.......#',
  '###.....#',
  '.#......#',
  '.......#.',
  '....###..',
]);

export const TurnRightIcon = icon([
  '..####...',
  '.#....#..',
  '#......#.',
  '#.......#',
  '#.....###',
  '#......#.',
  '.#.......',
  '..###....',
]);

export const SearchIcon = icon([
  '.####....',
  '#....#...',
  '#.##.#...',
  '#.#..#...',
  '#....#...',
  '.#####...',
  '.....##..',
  '......##.',
  '.......##',
]);

export const ChartIcon = icon([
  '.......##',
  '.......##',
  '....##.##',
  '....##.##',
  '.##.##.##',
  '.##.##.##',
  '.##.##.##',
  '.........',
  '#########',
]);

export const ScrollIcon = icon([
  '.#######.',
  '#.#....##',
  '.#.....#.',
  '.#.###.#.',
  '.#.....#.',
  '.#.###.#.',
  '.#.....#.',
  '##....#.#',
  '.#######.',
]);
