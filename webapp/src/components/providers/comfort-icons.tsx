import { PixelArt } from '@/components/ui/pixel-art';

export function NoteIcon() {
  return (
    <PixelArt
      scale={2}
      colors={{ k: 'currentColor' }}
      grid={[
        '...kkkkkk',
        '...kkkkkk',
        '...k....k',
        '...k....k',
        '...k....k',
        '.kkk..kkk',
        'kkkk.kkkk',
        'kkkk.kkkk',
        '.kk...kk.',
      ]}
    />
  );
}

const CHIME = [
  '.....kkkkkkkkk.....',
  '...kk....k....kk...',
  '..k.k....k....k.k..',
  '....k....k....k....',
  '....k....k....k....',
  '...kbk...k....k....',
  '...kbk..kyk..krk...',
  '...kbk..kyk..krk...',
  '...kkk..kyk..krk...',
  '........kyk..kkk...',
  '........kkk........',
];

export function WindChimeIcon({ muted }: { muted: boolean }) {
  return (
    <span className="relative">
      <PixelArt
        grid={CHIME}
        scale={2}
        colors={{ k: '#3A2A1E', b: '#A9D8F0', y: '#F6C744', r: '#E58C8A' }}
      />
      {muted ? (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-0 h-[3px] w-full -rotate-45 bg-[#a3402c]"
        />
      ) : null}
    </span>
  );
}
