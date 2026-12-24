import { z } from 'zod';

import { providerIdSchema } from '../ai/provider-id';
import { isIsoDate } from '../dates';
import { decorationRecordSchema } from '../decorations/validation';
import { MAX_TEXT } from '../journal/constants';
import { aiTranscriptSchema, moodSchema } from '../journal/validation';

export const EXPORT_FORMAT = 'journey-export';
export const EXPORT_VERSION = 1;

const timestamp = z.iso.datetime({ offset: true });

const entrySchema = z.object({
  id: z.uuid(),
  type: z.enum(['gratitude', 'reframe']),
  body: z.string().min(1).max(MAX_TEXT),
  moodRating: moodSchema,
  position: z.number().int().min(0).max(100_000),
  createdAt: timestamp,
  updatedAt: timestamp,
  tags: z.array(z.string().max(40)).max(30).default([]),
  reframe: z
    .object({
      emotions: z.array(z.string().max(40)).max(20).default([]),
      automaticThought: z.string().max(MAX_TEXT).default(''),
      thinkingTraps: z.array(z.string().max(60)).max(20).default([]),
      finalReframe: z.string().max(MAX_TEXT).default(''),
      moodBefore: moodSchema.default(null),
      moodAfter: moodSchema.default(null),
      status: z.enum(['draft', 'complete']),
      aiProvider: providerIdSchema.nullable().default(null),
      aiModel: z.string().max(200).nullable().default(null),
      aiTranscript: aiTranscriptSchema.nullable().default(null),
    })
    .nullable()
    .default(null),
});

export const journalExportSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.literal(EXPORT_VERSION),
  exportedAt: timestamp,
  profile: z
    .object({
      name: z.string().max(200),
      timezone: z.string().max(100),
      hemisphere: z.enum(['northern', 'southern']),
    })
    .partial()
    .default({}),
  days: z
    .array(
      z.object({
        date: z.string().refine(isIsoDate, 'Not a valid date'),
        entries: z.array(entrySchema).max(500),
        decorations: z.array(decorationRecordSchema).max(200).default([]),
      }),
    )
    .max(20_000),
  stickerUnlocks: z
    .array(
      z.object({
        slug: z.string().max(40),
        reason: z.string().max(60),
        unlockedAt: timestamp,
        seenAt: timestamp.nullable(),
      }),
    )
    .max(200)
    .default([]),
  interactions: z
    .array(z.object({ kind: z.string().max(40), count: z.number().int().min(0) }))
    .max(50)
    .default([]),
  monthlyRecaps: z
    .array(
      z.object({
        month: z.string().regex(/^\d{4}-\d{2}$/),
        summary: z.string().max(4000),
        provider: z.string().max(40),
        model: z.string().max(200),
        entryCount: z.number().int().min(0),
        generatedAt: timestamp,
      }),
    )
    .max(1200)
    .default([]),
});
export type JournalExport = z.infer<typeof journalExportSchema>;
export type ExportedDay = JournalExport['days'][number];
export type ExportedEntry = ExportedDay['entries'][number];
