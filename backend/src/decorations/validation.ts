import { z } from 'zod';

import {
  MAX_DOODLE_COORDS,
  MAX_DOODLE_STROKES,
  PENCIL_COLORS,
  PENCIL_SIZES,
  STICKER_SLUGS,
  WASHI_SLUGS,
} from './catalog';

/** Percent of the page; a little overhang past the edges is allowed. */
const pct = z.number().finite().min(-10).max(110);
const rotation = z.number().finite().min(-360).max(360);
const scale = z.number().finite().min(0.4).max(3);
const length = z.number().finite().min(8).max(140);
const zIndex = z.number().int().min(0).max(100_000);

export const pageSideSchema = z.enum(['left', 'right']);

const placement = {
  id: z.uuid(),
  side: pageSideSchema,
  x: pct,
  y: pct,
  rotation: rotation.default(0),
  z: zIndex.default(0),
};

/** A new sticker or strip of washi tape (the client picks the id, so it can show it at once). */
export const newDecorationSchema = z.discriminatedUnion('kind', [
  z.object({ ...placement, kind: z.literal('sticker'), slug: z.enum(STICKER_SLUGS), scale }),
  z.object({ ...placement, kind: z.literal('washi'), slug: z.enum(WASHI_SLUGS), length }),
]);
export type NewDecoration = z.input<typeof newDecorationSchema>;

/** Moving, turning, resizing or restacking an item (or moving it to the other page). */
export const decorationPatchSchema = z
  .object({ side: pageSideSchema, x: pct, y: pct, rotation, scale, length, z: zIndex })
  .partial()
  .strict();
export type DecorationPatch = z.input<typeof decorationPatchSchema>;

export const doodleStrokeSchema = z.object({
  color: z.enum(PENCIL_COLORS),
  size: z.union(PENCIL_SIZES.map((s) => z.literal(s))),
  /** Flat [x, y, x, y, …] in page percentages. */
  points: z
    .array(z.number().finite().min(-5).max(105))
    .min(2)
    .max(MAX_DOODLE_COORDS)
    .refine((p) => p.length % 2 === 0, 'Points come in x, y pairs'),
});
export type DoodleStroke = z.infer<typeof doodleStrokeSchema>;

/** All of one page's pencil strokes (an empty list clears the page's doodles). */
export const doodleInputSchema = z.object({
  side: pageSideSchema,
  strokes: z
    .array(doodleStrokeSchema)
    .max(MAX_DOODLE_STROKES, 'That’s a lot of doodling — try erasing a little first')
    .refine(
      (strokes) => strokes.reduce((n, s) => n + s.points.length, 0) <= MAX_DOODLE_COORDS,
      'That’s a lot of doodling — try erasing a little first',
    ),
});
export type DoodleInput = z.input<typeof doodleInputSchema>;

/** A stored decoration, as kept in an undo snapshot when its page is removed. */
export const decorationRecordSchema = z.object({
  id: z.uuid(),
  side: pageSideSchema,
  kind: z.enum(['sticker', 'washi', 'doodle']),
  slug: z.string().max(40).nullable(),
  x: pct,
  y: pct,
  rotation,
  scale,
  length: length.nullable(),
  z: zIndex,
  strokes: z.array(doodleStrokeSchema).max(MAX_DOODLE_STROKES).nullable(),
});
export type DecorationRecord = z.infer<typeof decorationRecordSchema>;
