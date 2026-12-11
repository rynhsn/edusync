-- Kunci (finalisasi) nilai per penilaian: selama terkunci, skor, data penilaian, dan dorongan hasil ujian ke penilaian itu
-- ditolak 409 `assessment_locked`. Membuka kunci wajib memasukkan ulang password akun pengguna.
-- CATATAN JURNAL: `when` 0140 = 1800325800000.
ALTER TABLE "assessment" ADD COLUMN "locked_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "assessment" ADD COLUMN "locked_by" text;
