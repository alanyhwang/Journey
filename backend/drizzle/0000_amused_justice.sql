CREATE TYPE "public"."ai_provider" AS ENUM('local', 'anthropic', 'openai', 'off');--> statement-breakpoint
CREATE TYPE "public"."hemisphere" AS ENUM('northern', 'southern');--> statement-breakpoint
CREATE TYPE "public"."typing_sound_style" AS ENUM('pencil', 'keyboard', 'typewriter');--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"ai_enabled" boolean DEFAULT false NOT NULL,
	"ai_provider" "ai_provider" DEFAULT 'off' NOT NULL,
	"ai_model" text,
	"ai_base_url" text,
	"cloud_ai_consented_at" timestamp with time zone,
	"monthly_token_cap" integer,
	"ambient_sound_enabled" boolean DEFAULT false NOT NULL,
	"ambient_volume" real DEFAULT 0.5 NOT NULL,
	"ui_sound_enabled" boolean DEFAULT true NOT NULL,
	"ui_volume" real DEFAULT 0.6 NOT NULL,
	"typing_sound_enabled" boolean DEFAULT true NOT NULL,
	"typing_sound_style" "typing_sound_style" DEFAULT 'pencil' NOT NULL,
	"happy_reminders_enabled" boolean DEFAULT true NOT NULL,
	"reduced_motion" boolean DEFAULT false NOT NULL,
	"hide_animals" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text DEFAULT 'Friend' NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"hemisphere" "hemisphere" DEFAULT 'northern' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;