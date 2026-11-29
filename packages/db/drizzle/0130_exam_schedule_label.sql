-- Nama ujian di jadwal kartu peserta (mis. satu mapel diuji per bagian). Aditif: null = nama mapel.
ALTER TABLE "exam" ADD COLUMN "schedule_label" text;
--> statement-breakpoint
ALTER TABLE "exam" ADD CONSTRAINT "exam_schedule_label_ck" CHECK ("schedule_label" IS NULL OR char_length("schedule_label") <= 120);
