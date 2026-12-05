-- Masa ujian dan pengawas. Acara kalender bertipe `exam` kini bisa mengatur jadwal pelajaran (`schedule_mode`), jam absensi gerbang
-- (`late_after`, `departure_from`), dan jenis ujiannya (`exam_type_id`). Semua kolom baru kosong = perilaku lama (acara hanya penanda).
-- Cakupan baru `level` (tingkat kelas, mis. "X") melengkapi school/class/program. Pengawas ujian disimpan per masa ujian, per ruang
-- (atau per kelas bila sekolah tidak memakai ruang), per sesi (tanggal + jam).
-- CATATAN JURNAL: `when` manual lebih besar dari 0134 (1799976600000): 0135 = 1800063000000.

-- 1. Kolom masa ujian pada acara kalender.
ALTER TABLE "calendar_event" ADD COLUMN "level" text;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD COLUMN "schedule_mode" text;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD COLUMN "late_after" text;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD COLUMN "departure_from" text;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD COLUMN "exam_type_id" uuid REFERENCES "exam_type"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_scope_ck" CHECK (
  ("scope" = 'school' AND "class_id" IS NULL AND "program_id" IS NULL AND "level" IS NULL)
  OR ("scope" = 'class' AND "class_id" IS NOT NULL)
  OR ("scope" = 'program' AND "program_id" IS NOT NULL)
  OR ("scope" = 'level' AND "level" IS NOT NULL AND char_length("level") BETWEEN 1 AND 20)
) NOT VALID;
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_exam_fields_ck" CHECK (
  "type" = 'exam' OR ("schedule_mode" IS NULL AND "late_after" IS NULL AND "departure_from" IS NULL AND "exam_type_id" IS NULL)
);
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_schedule_mode_ck" CHECK ("schedule_mode" IS NULL OR "schedule_mode" IN ('replace', 'overlap'));
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_gate_times_ck" CHECK (
  ("late_after" IS NULL OR "late_after" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
  AND ("departure_from" IS NULL OR "departure_from" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_school_id_uq" UNIQUE ("school_id", "id");
--> statement-breakpoint
CREATE INDEX "calendar_event_exam_idx" ON "calendar_event" ("school_id", "starts_on") WHERE "type" = 'exam';
--> statement-breakpoint

-- 2. Pengawas ujian: satu baris = satu guru mengawasi satu ruang (atau satu kelas) pada satu sesi masa ujian.
CREATE TABLE "exam_proctor" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
  "school_id" uuid NOT NULL REFERENCES "school"("id"),
  "event_id" uuid NOT NULL,
  "room_id" uuid,
  "class_id" uuid,
  "date" date NOT NULL,
  "starts_at" text NOT NULL,
  "ends_at" text NOT NULL,
  "teacher_id" uuid NOT NULL,
  "created_by" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "exam_proctor_place_ck" CHECK (("room_id" IS NULL) <> ("class_id" IS NULL)),
  CONSTRAINT "exam_proctor_time_ck" CHECK (
    "starts_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "ends_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "starts_at" < "ends_at"
  ),
  CONSTRAINT "exam_proctor_event_fk" FOREIGN KEY ("school_id", "event_id") REFERENCES "calendar_event"("school_id", "id") ON DELETE CASCADE,
  CONSTRAINT "exam_proctor_room_fk" FOREIGN KEY ("school_id", "room_id") REFERENCES "exam_room"("school_id", "id") ON DELETE CASCADE,
  CONSTRAINT "exam_proctor_class_fk" FOREIGN KEY ("school_id", "class_id") REFERENCES "class_room"("school_id", "id") ON DELETE CASCADE,
  CONSTRAINT "exam_proctor_teacher_fk" FOREIGN KEY ("school_id", "teacher_id") REFERENCES "teacher"("school_id", "id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX "exam_proctor_slot_uq" ON "exam_proctor" (
  "event_id", COALESCE("room_id", "class_id"), "date", "starts_at", "teacher_id"
);
--> statement-breakpoint
CREATE INDEX "exam_proctor_teacher_idx" ON "exam_proctor" ("school_id", "teacher_id", "date");
--> statement-breakpoint
CREATE INDEX "exam_proctor_event_idx" ON "exam_proctor" ("school_id", "event_id", "date");
--> statement-breakpoint
ALTER TABLE exam_proctor ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE exam_proctor FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON exam_proctor
  USING (school_id = ANY (app_school_ids()))
  WITH CHECK (school_id = ANY (app_school_ids()));
