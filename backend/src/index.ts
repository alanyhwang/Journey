import 'server-only';

export { getCurrentUser } from './auth/current-user';
export { checkDatabase } from './db/health';
export type { Settings, User } from './db/schema';

export {
  createGratitudeEntry,
  createReframeEntry,
  deleteEntry,
  getJournalDay,
  restoreEntry,
  updateGratitudeEntry,
  updateReframeEntry,
} from './journal/service';
export type { Owner } from './journal/service';
export {
  addDecoration,
  removeDecoration,
  saveDoodle,
  updateDecoration,
} from './decorations/service';
export { getLastWritten, getMonthSummary } from './journal/calendar';
export { JournalError, isJournalError } from './journal/errors';
export type { JournalErrorCode } from './journal/errors';

export { pickHappyReminder } from './reminders/happy-reminder';
export { openSunshineJar } from './reminders/sunshine';
export { getGarden } from './journal/garden';
export { checkRewards, countInteraction, getRewards, markRewardsSeen } from './rewards/service';
export { DEFAULT_PREFERENCES, getPreferences, updatePreferences } from './users/preferences';
export { syncBrowserTimezone } from './users/timezone';

export {
  getAiStatus,
  getCrisisResources,
  reflectOnMoment,
  suggestReframes,
  summarizeMonth,
  testAiConnection,
} from './ai/service';

export { listTags } from './journal/tags';
export { searchEntries } from './journal/search';
export { getInsights } from './journal/insights';
export { getMonthRecap } from './journal/recap';

export { exportJournal, importJournal } from './data/backup';
export { getAiSettings, recordCloudConsent, updateAiSettings } from './ai/settings';
export { isAiError } from './ai/types';

export * from './shared';
