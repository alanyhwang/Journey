import type { z } from 'zod';

import { toProviderId } from '../ai/provider-id';
import type { ReframeDetailRow } from '../db/schema';
import type { ReframeView } from './types';
import type { reframeInputSchema } from './validation';

export type ReframeColumns = Omit<ReframeDetailRow, 'entryId'>;

const EMPTY_REFRAME: ReframeColumns = {
  emotions: [],
  automaticThought: '',
  thinkingTraps: [],
  finalReframe: '',
  moodBefore: null,
  moodAfter: null,
  status: 'draft',
  aiProvider: null,
  aiModel: null,
  aiTranscript: null,
};

export function toReframeView(row: ReframeDetailRow): ReframeView {
  return {
    emotions: row.emotions,
    automaticThought: row.automaticThought,
    thinkingTraps: row.thinkingTraps,
    finalReframe: row.finalReframe,
    moodBefore: row.moodBefore,
    moodAfter: row.moodAfter,
    status: row.status,
    aiProvider: toProviderId(row.aiProvider),
    aiModel: row.aiModel,
    aiTranscript: row.aiTranscript ?? null,
  };
}

export function columnsFromInput(input: z.output<typeof reframeInputSchema>): ReframeColumns {
  return {
    emotions: input.emotions,
    automaticThought: input.automaticThought,
    thinkingTraps: input.thinkingTraps,
    finalReframe: input.finalReframe,
    moodBefore: input.moodBefore,
    moodAfter: input.moodAfter,
    status: input.finalReframe ? 'complete' : 'draft',
    aiProvider: input.aiProvider,
    aiModel: input.aiModel,
    aiTranscript: input.aiTranscript,
  };
}

export function columnsFromSnapshot(snapshot: ReframeView | null): ReframeColumns {
  return snapshot ?? EMPTY_REFRAME;
}
