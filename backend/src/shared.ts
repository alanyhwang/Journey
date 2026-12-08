/**
 * Client-safe exports of @journey/backend (`@journey/backend/shared`): pure helpers,
 * constants and types with no database or Node.js dependencies. Safe in client components.
 */
export {
  addDays,
  addMonths,
  addMonthsToMonth,
  daysBetween,
  daysInMonth,
  isFutureDate,
  isIsoDate,
  isIsoMonth,
  isValidTimezone,
  monthBounds,
  monthOf,
  todayIn,
} from './dates';
export type { IsoDate, IsoMonth } from './dates';
export {
  EMOTIONS,
  HIGHLIGHT_START,
  HIGHLIGHT_STOP,
  MAX_EMOTIONS,
  MAX_TEXT,
} from './journal/constants';
export type { Emotion } from './journal/constants';
export { dayMood, entryMood } from './journal/mood';
export type { EntryView, JournalDayView, ReframeView } from './journal/types';
export type { DeletedEntry, GratitudeInput, ReframeInput } from './journal/validation';
export type { CalendarDay, LastWritten, MonthView } from './journal/calendar';
export type { HappyReminderView } from './reminders/happy-reminder';
export type { AnniversarySpan } from './reminders/choose';
export type { Preferences, PreferencesPatch } from './users/preferences';

// AI reframing (phase 5): the trap catalog and serialisable types only.
export { THINKING_TRAPS, thinkingTrap } from './ai/thinking-traps';
export type { ThinkingTrapId } from './ai/thinking-traps';
export type {
  AiProviderOption,
  AiStatus,
  CrisisInfo,
  ReflectEvent,
  SuggestionResult,
} from './ai/service';
export type { AiSettings, AiSettingsPatch } from './ai/settings';
export type { CrisisKind, CrisisResource } from './ai/safety';
export type { ConnectionCheck, ProviderId } from './ai/types';
export type { AiTranscript } from './journal/validation';

// Decorations (phase 6): the catalogs and serialisable types.
export {
  MAX_DECORATIONS_PER_DAY,
  MAX_DOODLE_COORDS,
  MAX_DOODLE_STROKES,
  PENCIL_COLORS,
  PENCIL_SIZES,
  STICKER_CATEGORIES,
  STICKER_SLUGS,
  STICKERS,
  WASHI_SLUGS,
} from './decorations/catalog';
export type {
  PencilColor,
  PencilSize,
  StickerCategory,
  StickerSlug,
  WashiSlug,
} from './decorations/catalog';
export type { DecorationView, PageSide } from './decorations/types';
export type {
  DecorationPatch,
  DoodleInput,
  DoodleStroke,
  NewDecoration,
} from './decorations/validation';

// Delight (phase 7): rewards rules, the jar and the garden.
export { INTERACTIONS, REWARD_RULES, STARTER_STICKERS, seasonOfMonth } from './rewards/rules';
export type { InteractionKind } from './rewards/rules';
export type { RewardsView } from './rewards/service';
export type { SunshineNote } from './reminders/sunshine';
export type { GardenBed, GardenFlower, GardenView } from './journal/garden';

// Reflection & insight (phase 8): client-safe types and constants.
export type { TagCount } from './journal/tags';
export type { SearchInput, SearchResult, SearchView } from './journal/search';
export type { BestReframe, InsightsView, TrapInsight } from './journal/insights';
export type { MonthRecap, RecapSummary } from './journal/recap';
export type { SummaryResult } from './ai/service';

// Your data (phase 9).
export type { ImportSummary, JournalExport } from './data/backup';
