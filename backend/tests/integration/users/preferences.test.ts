import { beforeEach, describe, expect, it } from 'vitest';

import type { User } from '../../../src/db/schema';
import { JournalError } from '../../../src/journal/errors';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  updatePreferences,
} from '../../../src/users/preferences';
import { createTestUser, resetDb } from '../../support/db';

let user: User;

beforeEach(async () => {
  await resetDb();
  user = await createTestUser('UTC');
});

describe('preferences', () => {
  it('start with the plan’s defaults: UI + pencil typing sounds on', async () => {
    expect(await getPreferences(user)).toEqual(DEFAULT_PREFERENCES);
  });

  it('updates only what is sent and returns the full set', async () => {
    const after = await updatePreferences(user, { typingSoundStyle: 'typewriter', uiVolume: 0.3 });
    expect(after).toEqual({
      ...DEFAULT_PREFERENCES,
      typingSoundStyle: 'typewriter',
      uiVolume: 0.3,
    });
    expect(await getPreferences(user)).toEqual(after);
  });

  it('rejects unknown keys and out-of-range values', async () => {
    await expect(updatePreferences(user, { uiVolume: 2 })).rejects.toBeInstanceOf(JournalError);
    await expect(updatePreferences(user, { typingSoundStyle: 'quill' })).rejects.toBeInstanceOf(
      JournalError,
    );
    await expect(updatePreferences(user, { aiProvider: 'openai' })).rejects.toBeInstanceOf(
      JournalError,
    );
  });

  it('keeps users separate', async () => {
    const other = await createTestUser('UTC');
    await updatePreferences(user, { uiSoundEnabled: false });
    expect((await getPreferences(other)).uiSoundEnabled).toBe(true);
  });
});
