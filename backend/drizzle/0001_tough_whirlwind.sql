CREATE TYPE "public"."entry_type" AS ENUM('gratitude', 'reframe');--> statement-breakpoint
CREATE TYPE "public"."reframe_status" AS ENUM('draft', 'complete');--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"journal_day_id" uuid NOT NULL,
	"type" "entry_type" NOT NULL,
	"body" text NOT NULL,
	"mood_rating" smallint,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entries_mood_rating_range" CHECK ("entries"."mood_rating" between 0 and 5)
);
--> statement-breakpoint
CREATE TABLE "journal_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reframe_details" (
	"entry_id" uuid PRIMARY KEY NOT NULL,
	"emotions" text[] DEFAULT '{}'::text[] NOT NULL,
	"automatic_thought" text DEFAULT '' NOT NULL,
	"thinking_traps" text[] DEFAULT '{}'::text[] NOT NULL,
	"final_reframe" text DEFAULT '' NOT NULL,
	"mood_before" smallint,
	"mood_after" smallint,
	"status" "reframe_status" DEFAULT 'draft' NOT NULL,
	CONSTRAINT "reframe_mood_before_range" CHECK ("reframe_details"."mood_before" between 0 and 5),
	CONSTRAINT "reframe_mood_after_range" CHECK ("reframe_details"."mood_after" between 0 and 5)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "timezone_auto" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_journal_day_id_journal_days_id_fk" FOREIGN KEY ("journal_day_id") REFERENCES "public"."journal_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_days" ADD CONSTRAINT "journal_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reframe_details" ADD CONSTRAINT "reframe_details_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entries_journal_day_idx" ON "entries" USING btree ("journal_day_id");--> statement-breakpoint
CREATE INDEX "entries_updated_at_idx" ON "entries" USING btree ("updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "journal_days_user_date_uq" ON "journal_days" USING btree ("user_id","date");