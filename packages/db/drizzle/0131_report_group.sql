-- Mapel gabungan rapor: mapel pada tingkat/program yang sama dengan label sama tampil satu baris di rapor. Aditif: null = baris sendiri.
ALTER TABLE "curriculum_subject_allocation" ADD COLUMN "report_group" text;
--> statement-breakpoint
ALTER TABLE "curriculum_subject_allocation" ADD CONSTRAINT "curriculum_allocation_report_group_ck" CHECK ("report_group" IS NULL OR char_length("report_group") BETWEEN 1 AND 80);
