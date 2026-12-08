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

/*
 * Schema — plan.md §7.
 * Phase 0: the single (seeded) user and their settings.
 * Phase 1: journal days, entries and reframe details.
 * Later phases add tags, decorations, rewards, recaps… Every table is scoped by user
 * (directly or through journal_days) so multi-user can be added later.
 */

export const hemisphere = pgEnum('hemisphere', ['northern', 'southern']);
export const aiProvider = pgEnum('ai_provider', ['local', 'anthropic', 'openai', 'off']);
export const typingSoundStyle = pgEnum('typing_sound_style', ['pencil', 'keyboard', 'typewriter']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().default('Friend'),
  timezone: text('timezone').notNull().default('UTC'),
  /** When true, the timezone follows the browser (set false once edited by hand in settings). */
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

  // AI (plan §5). Keys are never stored here — only which provider/model to use.
  /** The user's AI on/off switch (AI also needs a configured provider in .env). */
  aiEnabled: boolean('ai_enabled').notNull().default(true),
  /** null = follow LLM_PROVIDER from .env until a provider is picked in settings. */
  aiProvider: aiProvider('ai_provider'),
  /** null = the provider's default model from .env. */
  aiModel: text('ai_model'),
  aiBaseUrl: text('ai_base_url'),
  cloudAiConsentedAt: timestamp('cloud_ai_consented_at', { withTimezone: true }),
  /** Which cloud provider the consent above was given for (plan §5.6). */
  cloudAiConsentProvider: aiProvider('cloud_ai_consent_provider'),
  monthlyTokenCap: integer('monthly_token_cap'),

  // Sound (plan §3.12): ambient off, UI + typing on, pencil-on-paper by default.
  ambientSoundEnabled: boolean('ambient_sound_enabled').notNull().default(false),
  ambientVolume: real('ambient_volume').notNull().default(0.5),
  /** Seasonal nature soundscapes (phase 7): birdsong, cicadas, rain, wind and fire. */
  natureSoundEnabled: boolean('nature_sound_enabled').notNull().default(false),
  natureVolume: real('nature_volume').notNull().default(0.5),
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

// ── Journal (phase 1) ────────────────────────────────────────────────────────

export const entryType = pgEnum('entry_type', ['gratitude', 'reframe']);

/** Postgres full-text search vector (phase 8). */
const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });
export const reframeStatus = pgEnum('reframe_status', ['draft', 'complete']);

/** One row per user per calendar date that has content. Created with the first entry. */
export const journalDays = pgTable(
  'journal_days',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** The user-local calendar date (YYYY-MM-DD); never in the future (enforced by the service). */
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
    /** Gratitude text, or the reframe's situation. */
    body: text('body').notNull(),
    /** Gratitude mood, 0–5 felted flowers (reframes keep before/after in reframe_details). */
    moodRating: smallint('mood_rating'),
    /** Order within its day and type (left/right page). */
    position: integer('position').notNull().default(0),
    /** Full-text search over the body (phase 8); reframe fields are matched at query time. */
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

/** The structured part of a reframe entry (1:1 with entries where type = 'reframe'). */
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
    /** Filled by the AI flow in phase 5; empty until then. */
    thinkingTraps: text('thinking_traps')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    finalReframe: text('final_reframe').notNull().default(''),
    moodBefore: smallint('mood_before'),
    moodAfter: smallint('mood_after'),
    status: reframeStatus('status').notNull().default('draft'),
    /** Which AI helped with this reframe (phase 5), if any — shown on the card. */
    aiProvider: text('ai_provider'),
    aiModel: text('ai_model'),
    /** The reflection conversation, kept with the entry: [{ role, content }]. */
    aiTranscript: jsonb('ai_transcript').$type<{ role: 'user' | 'assistant'; content: string }[]>(),
  },
  (t) => [
    check('reframe_mood_before_range', sql`${t.moodBefore} between 0 and 5`),
    check('reframe_mood_after_range', sql`${t.moodAfter} between 0 and 5`),
  ],
);

// ── Decorations (phase 6) ────────────────────────────────────────────────────

export const pageSide = pgEnum('page_side', ['left', 'right']);
export const decorationKind = pgEnum('decoration_kind', ['sticker', 'washi', 'doodle']);

/**
 * Stickers, washi tape and doodles on a journal page (plan §3.5–3.6). They share one layer
 * with one z-order. Positions are percentages of the page sheet, so they survive any window
 * size. A page's doodles are one row holding all its pencil strokes.
 */
export const decorations = pgTable(
  'decorations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    journalDayId: uuid('journal_day_id')
      .notNull()
      .references(() => journalDays.id, { onDelete: 'cascade' }),
    pageSide: pageSide('page_side').notNull(),
    kind: decorationKind('kind').notNull(),
    /** Sticker or washi pattern from the catalog; null for doodles. */
    assetSlug: text('asset_slug'),
    /** Centre of the item, as a percentage of the page's width / height. */
    xPct: real('x_pct').notNull().default(50),
    yPct: real('y_pct').notNull().default(50),
    rotationDeg: real('rotation_deg').notNull().default(0),
    scale: real('scale').notNull().default(1),
    /** Washi only: the tape's length as a percentage of the page width. */
    lengthPct: real('length_pct'),
    zIndex: integer('z_index').notNull().default(0),
    /** Doodles only: [{ color, size, points: [x, y, x, y, …] }] in page percentages. */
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

// ── Tags (phase 8) ───────────────────────────────────────────────────────────

/** A user's tags (plan §3.10): lowercased, unique per user. */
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

// ── Monthly recap (phase 8) ──────────────────────────────────────────────────

/** The optional AI-written summary of a month, cached (plan §3.9). Stats are never stored. */
export const monthlyRecaps = pgTable(
  'monthly_recaps',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** YYYY-MM. */
    yearMonth: text('year_month').notNull(),
    aiSummary: text('ai_summary').notNull(),
    aiProvider: text('ai_provider').notNull(),
    aiModel: text('ai_model').notNull(),
    /** How many entries the summary covered (a "Refresh summary" link appears when it grows). */
    entryCountAtGeneration: integer('entry_count_at_generation').notNull(),
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.yearMonth] })],
);

// ── Resurfacing (phase 2: happy reminders; phase 7: sunshine jar) ────────────

export const resurfaceSource = pgEnum('resurface_source', ['reminder', 'on_this_day', 'jar']);

/** Which past entries were shown back to the user, and when — so they don't repeat too soon. */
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

// ── Sticker rewards (phase 7) ─────────────────────────────────────────────────

/** Stickers unlocked by gentle milestones (plan §3.8). Never revoked. */
export const stickerUnlocks = pgTable(
  'sticker_unlocks',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stickerSlug: text('sticker_slug').notNull(),
    /** The milestone's id in the reward rules. */
    reason: text('reason').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
    /** When the "a new friend wandered in" note was shown; null until then. */
    seenAt: timestamp('seen_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stickerSlug] })],
);

/** How often each meadow interaction happened, for sticker unlocks (plan §4.3). */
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

// ── AI usage (phase 5) ───────────────────────────────────────────────────────

/** Tokens sent to cloud AI providers per month, for the usage counter and soft cap. */
export const aiUsage = pgTable(
  'ai_usage',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** YYYY-MM in the user's timezone. */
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
