-- Kop sekolah bersama (rapor, ujian, surat, kwitansi, SKL); null = kop bawaan.
ALTER TABLE "school_identity" ADD COLUMN "kop" jsonb;
