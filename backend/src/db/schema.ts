import { sql, type SQL } from 'drizzle-orm';
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const hemisphere = pgEnum('hemisphere', ['northern', 'southern']);
export const aiProvider = pgEnum('ai_provider', ['local', 'anthropic', 'openai', 'off']);
export const typingSoundStyle = pgEnum('typing_sound_style', ['pencil', 'keyboard', 'typewriter']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().default('Friend'),
  timezone: text('timezone').notNull().default('UTC'),
  timezoneAuto: boolean('timezone_auto').notNull().default(true),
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

  aiEnabled: boolean('ai_enabled').notNull().default(true),
  aiProvider: aiProvider('ai_provider'),
  aiModel: text('ai_model'),
  aiBaseUrl: text('ai_base_url'),
  cloudAiConsentedAt: timestamp('cloud_ai_consented_at', { withTimezone: true }),
  cloudAiConsentProvider: aiProvider('cloud_ai_consent_provider'),
  monthlyTokenCap: integer('monthly_token_cap'),

  ambientSoundEnabled: boolean('ambient_sound_enabled').notNull().default(false),
  ambientVolume: real('ambient_volume').notNull().default(0.5),
  natureSoundEnabled: boolean('nature_sound_enabled').notNull().default(false),
  natureVolume: real('nature_volume').notNull().default(0.5),
  uiSoundEnabled: boolean('ui_sound_enabled').notNull().default(true),
  uiVolume: real('ui_volume').notNull().default(0.6),
  typingSoundEnabled: boolean('typing_sound_enabled').notNull().default(true),
  typingSoundStyle: typingSoundStyle('typing_sound_style').notNull().default('pencil'),

  happyRemindersEnabled: boolean('happy_reminders_enabled').notNull().default(true),
  reducedMotion: boolean('reduced_motion').notNull().default(false),
  hideAnimals: boolean('hide_animals').notNull().default(false),

  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const entryType = pgEnum('entry_type', ['gratitude', 'reframe']);

const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });
export const reframeStatus = pgEnum('reframe_status', ['draft', 'complete']);

export const journalDays = pgTable(
  'journal_days',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex('journal_days_user_date_uq').on(t.userId, t.date)],
);

export const entries = pgTable(
  'entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    journalDayId: uuid('journal_day_id')
      .notNull()
      .references(() => journalDays.id, { onDelete: 'cascade' }),
    type: entryType('type').notNull(),
    body: text('body').notNull(),
    moodRating: smallint('mood_rating'),
    position: integer('position').notNull().default(0),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      (): SQL => sql`to_tsvector('english', ${entries.body})`,
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('entries_journal_day_idx').on(t.journalDayId),
    index('entries_search_idx').using('gin', t.searchVector),
    index('entries_updated_at_idx').on(t.updatedAt),
    check('entries_mood_rating_range', sql`${t.moodRating} between 0 and 5`),
  ],
);

export const reframeDetails = pgTable(
  'reframe_details',
  {
    entryId: uuid('entry_id')
      .primaryKey()
      .references(() => entries.id, { onDelete: 'cascade' }),
    emotions: text('emotions')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    automaticThought: text('automatic_thought').notNull().default(''),
    thinkingTraps: text('thinking_traps')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    finalReframe: text('final_reframe').notNull().default(''),
    moodBefore: smallint('mood_before'),
    moodAfter: smallint('mood_after'),
    status: reframeStatus('status').notNull().default('draft'),
    aiProvider: text('ai_provider'),
    aiModel: text('ai_model'),
    aiTranscript: jsonb('ai_transcript').$type<{ role: 'user' | 'assistant'; content: string }[]>(),
  },
  (t) => [
    check('reframe_mood_before_range', sql`${t.moodBefore} between 0 and 5`),
    check('reframe_mood_after_range', sql`${t.moodAfter} between 0 and 5`),
  ],
);

export const pageSide = pgEnum('page_side', ['left', 'right']);
export const decorationKind = pgEnum('decoration_kind', ['sticker', 'washi', 'doodle']);

export const decorations = pgTable(
  'decorations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    journalDayId: uuid('journal_day_id')
      .notNull()
      .references(() => journalDays.id, { onDelete: 'cascade' }),
    pageSide: pageSide('page_side').notNull(),
    kind: decorationKind('kind').notNull(),
    assetSlug: text('asset_slug'),
    xPct: real('x_pct').notNull().default(50),
    yPct: real('y_pct').notNull().default(50),
    rotationDeg: real('rotation_deg').notNull().default(0),
    scale: real('scale').notNull().default(1),
    lengthPct: real('length_pct'),
    zIndex: integer('z_index').notNull().default(0),
    strokeData: jsonb('stroke_data').$type<{ color: string; size: number; points: number[] }[]>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('decorations_journal_day_idx').on(t.journalDayId),
    uniqueIndex('decorations_one_doodle_per_page_uq')
      .on(t.journalDayId, t.pageSide)
      .where(sql`${t.kind} = 'doodle'`),
  ],
);

export const tags = pgTable(
  'tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
  },
  (t) => [uniqueIndex('tags_user_name_uq').on(t.userId, t.name)],
);

export const entryTags = pgTable(
  'entry_tags',
  {
    entryId: uuid('entry_id')
      .notNull()
      .references(() => entries.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.tagId] }), index('entry_tags_tag_idx').on(t.tagId)],
);

export const monthlyRecaps = pgTable(
  'monthly_recaps',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    yearMonth: text('year_month').notNull(),
    aiSummary: text('ai_summary').notNull(),
    aiProvider: text('ai_provider').notNull(),
    aiModel: text('ai_model').notNull(),
    entryCountAtGeneration: integer('entry_count_at_generation').notNull(),
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.yearMonth] })],
);

export const resurfaceSource = pgEnum('resurface_source', ['reminder', 'on_this_day', 'jar']);

export const resurfaced = pgTable(
  'resurfaced',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entryId: uuid('entry_id')
      .notNull()
      .references(() => entries.id, { onDelete: 'cascade' }),
    source: resurfaceSource('source').notNull(),
    shownAt: timestamp('shown_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('resurfaced_user_shown_idx').on(t.userId, t.shownAt)],
);

export const stickerUnlocks = pgTable(
  'sticker_unlocks',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stickerSlug: text('sticker_slug').notNull(),
    reason: text('reason').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
    seenAt: timestamp('seen_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stickerSlug] })],
);

export const interactionCounts = pgTable(
  'interaction_counts',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind] })],
);

export const aiUsage = pgTable(
  'ai_usage',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    yearMonth: text('year_month').notNull(),
    provider: aiProvider('provider').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    requests: integer('requests').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.yearMonth, t.provider] })],
);

export type User = typeof users.$inferSelect;
export type Settings = typeof settings.$inferSelect;
export type JournalDayRow = typeof journalDays.$inferSelect;
export type EntryRow = typeof entries.$inferSelect;
export type ReframeDetailRow = typeof reframeDetails.$inferSelect;
export type DecorationRow = typeof decorations.$inferSelect;
