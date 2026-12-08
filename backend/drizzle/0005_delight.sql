CREATE TABLE "interaction_counts" (
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "interaction_counts_user_id_kind_pk" PRIMARY KEY("user_id","kind")
);
--> statement-breakpoint
CREATE TABLE "sticker_unlocks" (
	"user_id" uuid NOT NULL,
	"sticker_slug" text NOT NULL,
	"reason" text NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	CONSTRAINT "sticker_unlocks_user_id_sticker_slug_pk" PRIMARY KEY("user_id","sticker_slug")
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "nature_sound_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "nature_volume" real DEFAULT 0.5 NOT NULL;--> statement-breakpoint
ALTER TABLE "interaction_counts" ADD CONSTRAINT "interaction_counts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticker_unlocks" ADD CONSTRAINT "sticker_unlocks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;