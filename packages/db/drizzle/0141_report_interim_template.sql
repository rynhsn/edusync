-- Templat rapor sementara (ATS) per sekolah: kolom nilai (komponen + judul), baris judul, penanda tangan. Divalidasi zod di API.
-- report_setting.interim_template  NULL = belum diatur.
-- CATATAN JURNAL: `when` 0141 = 1800329400000 (0140 dipakai perubahan lain di main).
ALTER TABLE "report_setting" ADD COLUMN "interim_template" jsonb;
