import type { IsoDate } from '../dates';
import type { DecorationView } from '../decorations/types';

/** Plain, serialisable views returned to the webapp (safe to pass to client components). */

export interface ReframeView {
  emotions: string[];
  automaticThought: string;
  thinkingTraps: string[];
  finalReframe: string;
  moodBefore: number | null;
  moodAfter: number | null;
  status: 'draft' | 'complete';
  /** Which AI helped (phase 5), or null for a reframe written by hand. */
  aiProvider: 'local' | 'anthropic' | 'openai' | null;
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
  /** Lowercased tag names (phase 8), alphabetical. */
  tags: string[];
}

export interface JournalDayView {
  date: IsoDate;
  today: IsoDate;
  isToday: boolean;
  /** False for a blank (not-yet-written) page — e.g. a backfill date. */
  exists: boolean;
  gratitude: EntryView[];
  reframes: EntryView[];
  /** Average of rated entries (plan §3.4), 0–5 with one decimal, or null. */
  dayMood: number | null;
  /** Stickers, washi tape and doodles on this spread (phase 6), bottom of the stack first. */
  decorations: DecorationView[];
  /** Nearest written days before/after this date, for flipping through the book. */
  previousDate: IsoDate | null;
  nextDate: IsoDate | null;
}
