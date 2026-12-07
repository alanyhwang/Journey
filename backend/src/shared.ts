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
export { EMOTIONS, MAX_EMOTIONS, MAX_TEXT } from './journal/constants';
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
