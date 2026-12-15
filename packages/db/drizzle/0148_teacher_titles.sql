-- Gelar depan dan belakang guru; full_name (nama bergelar) dipakai di semua tampilan dan dokumen.
ALTER TABLE "teacher" ADD COLUMN "title_prefix" text;--> statement-breakpoint
ALTER TABLE "teacher" ADD COLUMN "title_suffix" text;--> statement-breakpoint
ALTER TABLE "teacher" ADD COLUMN "full_name" text GENERATED ALWAYS AS (coalesce(title_prefix || ' ', '') || name || coalesce(', ' || title_suffix, '')) STORED NOT NULL;
