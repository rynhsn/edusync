-- Tata letak PDF rapor hasil belajar dari designer; null = tata letak bawaan.
ALTER TABLE "report_setting" ADD COLUMN "report_layout" jsonb;
