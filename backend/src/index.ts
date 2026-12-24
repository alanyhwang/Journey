import 'server-only';

export { getCurrentUser } from './auth/current-user';
export { checkDatabase } from './db/health';
export type { Settings, User } from './db/schema';

export {
  createGratitudeEntry,
  createReframeEntry,
  updateGratitudeEntry,
  updateReframeEntry,
} from './journal/entries';
export { deleteEntry, restoreEntry } from './journal/deleted-entries';
export { getJournalDay } from './journal/journal-day';
export type { Owner } from './users/owner';
export {
  addDecoration,
  removeDecoration,
  saveDoodle,
  updateDecoration,
} from './decorations/service';
export { getLastWritten, getMonthSummary } from './journal/calendar';
export { JournalError, isJournalError } from './errors';
export type { JournalErrorCode } from './errors';

export { pickHappyReminder } from './reminders/happy-reminder';
export { openSunshineJar } from './reminders/sunshine';
export { getGarden } from './journal/garden';
export { checkRewards, countInteraction, getRewards, markRewardsSeen } from './rewards/service';
export { DEFAULT_PREFERENCES, getPreferences, updatePreferences } from './users/preferences';
export { syncBrowserTimezone } from './users/timezone';

export { getAiStatus, testAiConnection } from './ai/status';
export { getCrisisResources } from './ai/crisis';
export { reflectOnMoment, suggestReframes } from './ai/reframing';
export { summarizeMonth } from './ai/month-summary';

export { listTags } from './journal/tags';
export { searchEntries } from './journal/search';
export { getInsights } from './journal/insights';
export { getMonthRecap } from './journal/recap';

export { exportJournal } from './data/export-journal';
export { importJournal } from './data/import-journal';
export { getAiSettings, recordCloudConsent, updateAiSettings } from './ai/settings';
export { isAiError } from './ai/types';

export * from './shared';
