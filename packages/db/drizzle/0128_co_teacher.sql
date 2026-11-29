-- Pengampu bersama (team teaching): guru tambahan pada (kelas, mapel) yang sama dengan guru utama di teaching_assignment,
-- plus label bagian pada penilaian. Aditif: tanpa baris = perilaku persis seperti sebelumnya; teaching_assignment tidak berubah.
-- CATATAN JURNAL: `when` manual lebih besar dari 0127 dan dari baris percobaan lokal yang dibatalkan: 0128 = 1799458200000.

CREATE TABLE "teaching_assignment_co_teacher" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
  "school_id" uuid NOT NULL REFERENCES "school"("id"),
  "class_id" uuid NOT NULL,
  "subject_id" uuid NOT NULL,
  "teacher_id" uuid NOT NULL,
  "part_label" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "teaching_assignment_co_teacher_uq" UNIQUE ("class_id", "subject_id", "teacher_id"),
  CONSTRAINT "teaching_assignment_co_teacher_part_ck" CHECK ("part_label" IS NULL OR char_length("part_label") BETWEEN 1 AND 80),
  CONSTRAINT "teaching_assignment_co_teacher_class_fk" FOREIGN KEY ("school_id", "class_id") REFERENCES "class_room"("school_id", "id"),
  CONSTRAINT "teaching_assignment_co_teacher_subject_fk" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subject"("school_id", "id"),
  CONSTRAINT "teaching_assignment_co_teacher_teacher_fk" FOREIGN KEY ("school_id", "teacher_id") REFERENCES "teacher"("school_id", "id")
);
--> statement-breakpoint
CREATE INDEX "teaching_assignment_co_teacher_teacher_idx" ON "teaching_assignment_co_teacher" ("school_id", "teacher_id");
--> statement-breakpoint
ALTER TABLE teaching_assignment_co_teacher ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE teaching_assignment_co_teacher FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON teaching_assignment_co_teacher
  USING (school_id = ANY (app_school_ids()))
  WITH CHECK (school_id = ANY (app_school_ids()));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON teaching_assignment_co_teacher TO edusync_app;
--> statement-breakpoint
ALTER TABLE "assessment" ADD COLUMN "part_label" text;
--> statement-breakpoint
ALTER TABLE "assessment" ADD CONSTRAINT "assessment_part_label_ck" CHECK ("part_label" IS NULL OR char_length("part_label") BETWEEN 1 AND 80);
