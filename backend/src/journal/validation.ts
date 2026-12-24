import { z } from 'zod';

import { THINKING_TRAP_IDS } from '../ai/thinking-traps';
import { isIsoDate } from '../dates';
import { decorationRecordSchema } from '../decorations/validation';
import { EMOTIONS, MAX_EMOTIONS, MAX_TEXT } from './constants';
import { tagListSchema } from './tags';

export const isoDateSchema = z.string().refine(isIsoDate, 'Not a valid date (YYYY-MM-DD)');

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
  tags: tagListSchema,
});
export type GratitudeInput = z.input<typeof gratitudeInputSchema>;

export const aiProviderSchema = z.enum(['local', 'anthropic', 'openai']);

export const aiTranscriptSchema = z
  .array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().max(MAX_TEXT * 2),
    }),
  )
  .max(12);
export type AiTranscript = z.infer<typeof aiTranscriptSchema>;

export const reframeInputSchema = z.object({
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
  thinkingTraps: z
    .array(z.enum(THINKING_TRAP_IDS))
    .max(6)
    .default([])
    .transform((list) => [...new Set(list)]),
  aiProvider: aiProviderSchema.nullable().default(null),
  aiModel: z.string().trim().max(200).nullable().default(null),
  aiTranscript: aiTranscriptSchema.nullable().default(null),
  tags: tagListSchema,
});
export type ReframeInput = z.input<typeof reframeInputSchema>;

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
      aiProvider: aiProviderSchema.nullable().default(null),
      aiModel: z.string().max(200).nullable().default(null),
      aiTranscript: aiTranscriptSchema.nullable().default(null),
    })
    .nullable(),
  tags: z.array(z.string().max(40)).max(30).default([]),
  decorations: z.array(decorationRecordSchema).max(200).default([]),
});
export type DeletedEntry = z.infer<typeof deletedEntrySchema>;
