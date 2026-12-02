-- Konten situs publik: foto sampul, sambutan kepala sekolah, tombol statistik, dan galeri foto.
ALTER TABLE "school_profile" ADD COLUMN "cover_file_id" uuid;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD COLUMN "principal_name" text;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD COLUMN "principal_message" text;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD COLUMN "principal_photo_file_id" uuid;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD COLUMN "show_stats" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD CONSTRAINT "school_profile_cover_file_id_school_file_id_fk" FOREIGN KEY ("cover_file_id") REFERENCES "public"."school_file"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "school_profile" ADD CONSTRAINT "school_profile_principal_photo_file_id_school_file_id_fk" FOREIGN KEY ("principal_photo_file_id") REFERENCES "public"."school_file"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "school_site_photo" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
  "school_id" uuid NOT NULL REFERENCES "school"("id"),
  "file_id" uuid NOT NULL REFERENCES "school_file"("id") ON DELETE CASCADE,
  "caption" text,
  "sort" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "school_site_photo_caption_ck" CHECK ("caption" IS NULL OR char_length("caption") <= 200)
);
--> statement-breakpoint
CREATE INDEX "school_site_photo_school_idx" ON "school_site_photo" ("school_id", "sort");
--> statement-breakpoint
ALTER TABLE school_site_photo ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE school_site_photo FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON school_site_photo
  USING (school_id = ANY (app_school_ids()))
  WITH CHECK (school_id = ANY (app_school_ids()));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON school_site_photo TO edusync_app;
