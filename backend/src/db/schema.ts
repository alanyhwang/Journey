import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

/*
 * Phase 0 schema: the single (seeded) user and their settings.
 * Journal tables (JournalDay, Entry, ReframeDetail, Tag, Decoration, …) arrive in phase 1
 * — see plan.md §7. Every table is scoped by user_id so multi-user can be added later.
 */

export const hemisphere = pgEnum('hemisphere', ['northern', 'southern']);
export const aiProvider = pgEnum('ai_provider', ['local', 'anthropic', 'openai', 'off']);
export const typingSoundStyle = pgEnum('typing_sound_style', ['pencil', 'keyboard', 'typewriter']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().default('Friend'),
  timezone: text('timezone').notNull().default('UTC'),
  hemisphere: hemisphere('hemisphere').notNull().default('northern'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const settings = pgTable('settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),

  // AI (plan §5). Keys are never stored here — only which provider/model to use.
  aiEnabled: boolean('ai_enabled').notNull().default(false),
  aiProvider: aiProvider('ai_provider').notNull().default('off'),
  aiModel: text('ai_model'),
  aiBaseUrl: text('ai_base_url'),
  cloudAiConsentedAt: timestamp('cloud_ai_consented_at', { withTimezone: true }),
  monthlyTokenCap: integer('monthly_token_cap'),

  // Sound (plan §3.12): ambient off, UI + typing on, pencil-on-paper by default.
  ambientSoundEnabled: boolean('ambient_sound_enabled').notNull().default(false),
  ambientVolume: real('ambient_volume').notNull().default(0.5),
  uiSoundEnabled: boolean('ui_sound_enabled').notNull().default(true),
  uiVolume: real('ui_volume').notNull().default(0.6),
  typingSoundEnabled: boolean('typing_sound_enabled').notNull().default(true),
  typingSoundStyle: typingSoundStyle('typing_sound_style').notNull().default('pencil'),

  // Comfort & delight
  happyRemindersEnabled: boolean('happy_reminders_enabled').notNull().default(true),
  reducedMotion: boolean('reduced_motion').notNull().default(false),
  hideAnimals: boolean('hide_animals').notNull().default(false),

  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type Settings = typeof settings.$inferSelect;
