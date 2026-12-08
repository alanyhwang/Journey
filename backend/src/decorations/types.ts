import type { StickerSlug, WashiSlug } from './catalog';
import type { DoodleStroke } from './validation';

export type PageSide = 'left' | 'right';

/** A decoration on a journal page (plan §3.5–3.6), safe to pass to client components. */
export type DecorationView =
  | {
      id: string;
      kind: 'sticker';
      side: PageSide;
      slug: StickerSlug;
      /** Centre, as percentages of the page's width / height. */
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
      /** Percentage of the page width. */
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
