CREATE TABLE "ai_usage" (
	"user_id" uuid NOT NULL,
	"year_month" text NOT NULL,
	"provider" "ai_provider" NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"requests" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ai_usage_user_id_year_month_provider_pk" PRIMARY KEY("user_id","year_month","provider")
);
--> statement-breakpoint
ALTER TABLE "settings" ALTER COLUMN "ai_enabled" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "settings" ALTER COLUMN "ai_provider" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "settings" ALTER COLUMN "ai_provider" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "reframe_details" ADD COLUMN "ai_provider" text;--> statement-breakpoint
ALTER TABLE "reframe_details" ADD COLUMN "ai_model" text;--> statement-breakpoint
ALTER TABLE "reframe_details" ADD COLUMN "ai_transcript" jsonb;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "cloud_ai_consent_provider" "ai_provider";--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Settings still on the old untouched defaults (AI off, never configured) now follow .env.
UPDATE "settings" SET "ai_enabled" = true, "ai_provider" = NULL WHERE "ai_enabled" = false AND "ai_provider" = 'off';
