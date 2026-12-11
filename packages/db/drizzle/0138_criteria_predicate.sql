-- Predikat ikut KKTP: tiap KKTP (tanpa TP) boleh punya batas predikat A/B/C sendiri, dan sekolah memilih sumber predikat.
-- grading_setting.predicate_source          NULL = school (batas sekolah) | 'school' | 'criteria' (batas KKTP mapel bila diisi)
-- semester_grading_config.predicate_source  salinan beku (sparse: NULL bila bawaan); kode lama mengabaikannya.
-- achievement_criteria.predicate_a/b/c      kosong ketiganya, atau terisi ketiganya dengan A > B > C, 1..100.
-- CATATAN JURNAL: `when` 0138 = 1800322100000.
ALTER TABLE "grading_setting" ADD COLUMN "predicate_source" text;
--> statement-breakpoint
ALTER TABLE "grading_setting" ADD CONSTRAINT "grading_setting_predicate_source_ck" CHECK ("predicate_source" IS NULL OR "predicate_source" IN ('school', 'criteria'));
--> statement-breakpoint
ALTER TABLE "semester_grading_config" ADD COLUMN "predicate_source" text;
--> statement-breakpoint
ALTER TABLE "semester_grading_config" ADD CONSTRAINT "semester_grading_config_predicate_source_ck" CHECK ("predicate_source" IS NULL OR "predicate_source" IN ('school', 'criteria'));
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD COLUMN "predicate_a" integer;
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD COLUMN "predicate_b" integer;
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD COLUMN "predicate_c" integer;
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD CONSTRAINT "achievement_criteria_predicate_ck" CHECK (
  ("predicate_a" IS NULL AND "predicate_b" IS NULL AND "predicate_c" IS NULL)
  OR ("predicate_a" <= 100 AND "predicate_a" > "predicate_b" AND "predicate_b" > "predicate_c" AND "predicate_c" >= 1)
);
