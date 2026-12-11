-- Ambang nilai penuh aturan impor e-Rapor: nilai rapor di bawah ambang wajib punya minimal satu TP belum tercapai (R), nilai
-- pada/di atas ambang tidak boleh punya R. Hanya untuk tanda di layar Ketercapaian TP; tidak ikut salinan beku semester.
-- grading_setting.erapor_full_score  NULL = 100 (bawaan e-Rapor) | 1..100.
-- CATATAN JURNAL: `when` 0139 = 1800322200000.
ALTER TABLE "grading_setting" ADD COLUMN "erapor_full_score" integer;
--> statement-breakpoint
ALTER TABLE "grading_setting" ADD CONSTRAINT "grading_setting_erapor_full_score_ck" CHECK ("erapor_full_score" IS NULL OR "erapor_full_score" BETWEEN 1 AND 100);
