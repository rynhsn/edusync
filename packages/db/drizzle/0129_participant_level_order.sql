-- Urutan tingkat kelas untuk nomor urut peserta se-sekolah (per jenis ujian). Aditif: null = tingkat naik seperti sebelumnya.
ALTER TABLE "exam_type" ADD COLUMN "participant_no_level_order" text[];
--> statement-breakpoint
ALTER TABLE "exam_type" ADD CONSTRAINT "exam_type_participant_level_order_ck" CHECK ("participant_no_level_order" IS NULL OR cardinality("participant_no_level_order") <= 20);
