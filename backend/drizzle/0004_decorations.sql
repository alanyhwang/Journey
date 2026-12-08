CREATE TYPE "public"."decoration_kind" AS ENUM('sticker', 'washi', 'doodle');--> statement-breakpoint
CREATE TYPE "public"."page_side" AS ENUM('left', 'right');--> statement-breakpoint
CREATE TABLE "decorations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"journal_day_id" uuid NOT NULL,
	"page_side" "page_side" NOT NULL,
	"kind" "decoration_kind" NOT NULL,
	"asset_slug" text,
	"x_pct" real DEFAULT 50 NOT NULL,
	"y_pct" real DEFAULT 50 NOT NULL,
	"rotation_deg" real DEFAULT 0 NOT NULL,
	"scale" real DEFAULT 1 NOT NULL,
	"length_pct" real,
	"z_index" integer DEFAULT 0 NOT NULL,
	"stroke_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "decorations" ADD CONSTRAINT "decorations_journal_day_id_journal_days_id_fk" FOREIGN KEY ("journal_day_id") REFERENCES "public"."journal_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decorations_journal_day_idx" ON "decorations" USING btree ("journal_day_id");--> statement-breakpoint
CREATE UNIQUE INDEX "decorations_one_doodle_per_page_uq" ON "decorations" USING btree ("journal_day_id","page_side") WHERE "decorations"."kind" = 'doodle';