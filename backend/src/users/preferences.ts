import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '../db';
import { settings, type User } from '../db/schema';
import { JournalError } from '../journal/errors';

export interface Preferences {
  uiSoundEnabled: boolean;
  uiVolume: number;
  typingSoundEnabled: boolean;
  typingSoundStyle: 'pencil' | 'keyboard' | 'typewriter';
  reducedMotion: boolean;
  hideAnimals: boolean;
  ambientSoundEnabled: boolean;
  ambientVolume: number;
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
