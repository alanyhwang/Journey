import type { ProviderId } from '../ai/provider-id';
import type { IsoDate } from '../dates';
import type { DecorationView } from '../decorations/types';

export interface ReframeView {
  emotions: string[];
  automaticThought: string;
  thinkingTraps: string[];
  finalReframe: string;
  moodBefore: number | null;
  moodAfter: number | null;
  status: 'draft' | 'complete';
  aiProvider: ProviderId | null;
  aiModel: string | null;
  aiTranscript: { role: 'user' | 'assistant'; content: string }[] | null;
}

export interface EntryView {
  id: string;
  type: 'gratitude' | 'reframe';
  body: string;
  moodRating: number | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  reframe: ReframeView | null;
  tags: string[];
}

export interface JournalDayView {
  date: IsoDate;
  today: IsoDate;
  isToday: boolean;
  exists: boolean;
  gratitude: EntryView[];
  reframes: EntryView[];
  dayMood: number | null;
  decorations: DecorationView[];
  previousDate: IsoDate | null;
  nextDate: IsoDate | null;
}
