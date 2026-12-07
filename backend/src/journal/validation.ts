import { z } from 'zod';

import { isIsoDate } from '../dates';
import { EMOTIONS, MAX_EMOTIONS, MAX_TEXT } from './constants';

export const isoDateSchema = z.string().refine(isIsoDate, 'Not a valid date (YYYY-MM-DD)');

/** 0–5 felted flowers, or null for "not rated". */
export const moodSchema = z.number().int().min(0).max(5).nullable();

const requiredText = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} can’t be empty`)
    .max(MAX_TEXT, `${label} is too long (max ${MAX_TEXT} characters)`);

const optionalText = (label: string) =>
  z.string().trim().max(MAX_TEXT, `${label} is too long (max ${MAX_TEXT} characters)`);

export const gratitudeInputSchema = z.object({
  body: requiredText('Your entry'),
  moodRating: moodSchema.default(null),
});
export type GratitudeInput = z.input<typeof gratitudeInputSchema>;

export const reframeInputSchema = z.object({
  /** What happened — stored as the entry body. */
  situation: requiredText('The situation'),
  emotions: z
    .array(z.enum(EMOTIONS))
    .max(MAX_EMOTIONS)
    .default([])
    .transform((list) => [...new Set(list)]),
  automaticThought: optionalText('The thought').default(''),
  finalReframe: optionalText('The reframe').default(''),
  moodBefore: moodSchema.default(null),
  moodAfter: moodSchema.default(null),
});
export type ReframeInput = z.input<typeof reframeInputSchema>;

/** Everything needed to put a deleted entry back exactly as it was (undo). */
export const deletedEntrySchema = z.object({
  id: z.uuid(),
  date: isoDateSchema,
  type: z.enum(['gratitude', 'reframe']),
  body: z.string().max(MAX_TEXT),
  moodRating: moodSchema,
  position: z.number().int().min(0),
  createdAt: z.iso.datetime({ offset: true }),
  reframe: z
    .object({
      emotions: z.array(z.string().max(40)).max(MAX_EMOTIONS),
      automaticThought: z.string().max(MAX_TEXT),
      thinkingTraps: z.array(z.string().max(60)).max(20),
      finalReframe: z.string().max(MAX_TEXT),
      moodBefore: moodSchema,
      moodAfter: moodSchema,
      status: z.enum(['draft', 'complete']),
    })
    .nullable(),
});
export type DeletedEntry = z.infer<typeof deletedEntrySchema>;
