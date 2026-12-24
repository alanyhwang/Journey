import type { StickerSlug, WashiSlug } from './catalog';
import type { DoodleStroke } from './validation';

export type PageSide = 'left' | 'right';

export type DecorationView =
  | {
      id: string;
      kind: 'sticker';
      side: PageSide;
      slug: StickerSlug;
      x: number;
      y: number;
      rotation: number;
      scale: number;
      z: number;
    }
  | {
      id: string;
      kind: 'washi';
      side: PageSide;
      slug: WashiSlug;
      x: number;
      y: number;
      rotation: number;
      length: number;
      z: number;
    }
  | {
      id: string;
      kind: 'doodle';
      side: PageSide;
      strokes: DoodleStroke[];
      z: number;
    };
