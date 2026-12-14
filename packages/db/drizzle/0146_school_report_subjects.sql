-- Daftar mapel rapor sekolah (unduhan "pilih mapel"); NULL = belum diatur, unduhan memakai semua mapel.
ALTER TABLE "report_setting" ADD COLUMN "school_report_subjects" uuid[];
