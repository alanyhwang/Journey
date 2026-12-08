import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '../db';
import { settings, type User } from '../db/schema';
import { JournalError } from '../journal/errors';

/** The settings the webapp needs on every page: sound + motion comfort (plan §3.12–3.13). */
export interface Preferences {
  uiSoundEnabled: boolean;
  uiVolume: number;
  typingSoundEnabled: boolean;
  typingSoundStyle: 'pencil' | 'keyboard' | 'typewriter';
  reducedMotion: boolean;
  /** Focus mode: no animals in the meadow (plan §3.13). */
  hideAnimals: boolean;
  /** Cozy background music (plan §3.12, D22: off by default). */
  ambientSoundEnabled: boolean;
  ambientVolume: number;
  /** Seasonal nature soundscapes (phase 7, off by default). */
  natureSoundEnabled: boolean;
  natureVolume: number;
}

export const DEFAULT_PREFERENCES: Preferences = {
  uiSoundEnabled: true,
  uiVolume: 0.6,
  typingSoundEnabled: true,
  typingSoundStyle: 'pencil',
  reducedMotion: false,
  hideAnimals: false,
  ambientSoundEnabled: false,
  ambientVolume: 0.5,
  natureSoundEnabled: false,
  natureVolume: 0.5,
};

export const preferencesPatchSchema = z
  .object({
    uiSoundEnabled: z.boolean(),
    uiVolume: z.number().min(0).max(1),
    typingSoundEnabled: z.boolean(),
    typingSoundStyle: z.enum(['pencil', 'keyboard', 'typewriter']),
    reducedMotion: z.boolean(),
    hideAnimals: z.boolean(),
    ambientSoundEnabled: z.boolean(),
    ambientVolume: z.number().min(0).max(1),
    natureSoundEnabled: z.boolean(),
    natureVolume: z.number().min(0).max(1),
  })
  .partial()
  .strict();
export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;

type Owner = Pick<User, 'id'>;

const columns = {
  uiSoundEnabled: settings.uiSoundEnabled,
  uiVolume: settings.uiVolume,
  typingSoundEnabled: settings.typingSoundEnabled,
  typingSoundStyle: settings.typingSoundStyle,
  reducedMotion: settings.reducedMotion,
  hideAnimals: settings.hideAnimals,
  ambientSoundEnabled: settings.ambientSoundEnabled,
  ambientVolume: settings.ambientVolume,
  natureSoundEnabled: settings.natureSoundEnabled,
  natureVolume: settings.natureVolume,
};

export async function getPreferences(owner: Owner): Promise<Preferences> {
  const [row] = await getDb()
    .select(columns)
    .from(settings)
    .where(eq(settings.userId, owner.id))
    .limit(1);
  return row ?? DEFAULT_PREFERENCES;
}

/** Updates some preferences (validated) and returns the full, current set. */
export async function updatePreferences(owner: Owner, patch: unknown): Promise<Preferences> {
  const parsed = preferencesPatchSchema.safeParse(patch);
  if (!parsed.success) throw JournalError.fromZod(parsed.error);
  if (Object.keys(parsed.data).length > 0) {
    await getDb()
      .insert(settings)
      .values({ userId: owner.id, ...parsed.data })
      .onConflictDoUpdate({ target: settings.userId, set: parsed.data });
  }
  return getPreferences(owner);
}
