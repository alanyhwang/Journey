CREATE TYPE "public"."resurface_source" AS ENUM('reminder', 'on_this_day', 'jar');--> statement-breakpoint
CREATE TABLE "resurfaced" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"entry_id" uuid NOT NULL,
	"source" "resurface_source" NOT NULL,
	"shown_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "resurfaced" ADD CONSTRAINT "resurfaced_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resurfaced" ADD CONSTRAINT "resurfaced_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "resurfaced_user_shown_idx" ON "resurfaced" USING btree ("user_id","shown_at");