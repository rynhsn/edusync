-- Tata letak rapor sementara bawaan (dari template bawaan platform), dipakai selama sekolah belum menyimpan templat rapor sementara sendiri.
ALTER TABLE "report_setting" ADD COLUMN "interim_layout" jsonb;
