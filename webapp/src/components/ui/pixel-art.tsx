type Grid = readonly string[];

function runs(grid: Grid, colors: Record<string, string>) {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x] as string;
      const fill = colors[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (row[x + w] === ch) w++;
      rects.push({ x, y, w, fill });
      x += w;
    }
  });
  return rects;
}

export function PixelArt({
  grid,
  colors,
  scale = 3,
  className,
  label,
}: {
  grid: Grid;
  colors: Record<string, string>;
  scale?: number;
  className?: string;
  label?: string;
}) {
  const w = Math.max(...grid.map((r) => r.length));
  const h = grid.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {runs(grid, colors).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}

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

export const CalendarIcon = icon([
  '.#.....#.',
  '#########',
  '#########',
  '#.......#',
  '#.#.#.#.#',
  '#.......#',
  '#.#.#.#.#',
  '#.......#',
  '#########',
]);

export const BookIcon = icon([
  '###...###',
  '#..#.#..#',
  '#..#.#..#',
  '#..#.#..#',
  '#..#.#..#',
  '#..#.#..#',
  '###.#.###',
  '...###...',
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
