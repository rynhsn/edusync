-- Langganan baru: modul inti (jadwal + pengumuman) selalu aktif, tingkat murid menjadi PENGALI harga unit,
-- dan paket (bundle) punya harga sendiri. Semua perubahan data di bawah memakai UPSERT: di database baru migrasi
-- jalan SEBELUM seedCatalog, jadi baris katalog harus ikut dibuat di sini (kalau tidak, seed akan memasukkan
-- keadaan awal dan membatalkan penonaktifan). Item katalog yang tidak ada di DEFAULT_CATALOG tidak pernah
-- diaktifkan ulang oleh seed (ON CONFLICT DO NOTHING).
ALTER TABLE "catalog_item" ADD COLUMN "price_factor" numeric(4,2) DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "catalog_item" ADD CONSTRAINT "catalog_item_price_factor_ck" CHECK ("price_factor" > 0);
--> statement-breakpoint
ALTER TABLE "plan_preset" ADD COLUMN "price_monthly" integer;
--> statement-breakpoint
ALTER TABLE "plan_preset" ADD CONSTRAINT "plan_preset_price_ck" CHECK ("price_monthly" IS NULL OR "price_monthly" >= 0);
--> statement-breakpoint
-- Paket yang dipilih unit (kosong = tanpa paket, harga per modul). Dipakai saat perpanjangan.
ALTER TABLE "school" ADD COLUMN "plan_preset" text;
--> statement-breakpoint
INSERT INTO catalog_item (kind, key, name, price_monthly, sort, requires, max_students, price_factor) VALUES
  ('base',   'core',            'Modul inti',            150000, 0,  '[]',               NULL, 1),
  ('tier',   't300',            'Sampai 300 murid',      0,      1,  '[]',               300,  1),
  ('tier',   't800',            '301 sampai 800 murid',  0,      2,  '[]',               800,  1.6),
  ('tier',   't1500',           '801 sampai 1.500 murid',0,      3,  '[]',               1500, 2.5),
  ('module', 'attendance',      'Absensi',               100000, 10, '[]',               NULL, 1),
  ('module', 'grades',          'Nilai dan rapor',       100000, 11, '[]',               NULL, 1),
  ('module', 'admissions',      'SPMB',                  75000,  14, '[]',               NULL, 1),
  ('module', 'website',         'Situs sekolah',         50000,  15, '[]',               NULL, 1),
  ('module', 'administration',  'Administrasi',          50000,  16, '[]',               NULL, 1),
  ('module', 'tahfidz',         'Tahfidz dan ibadah',    50000,  18, '[]',               NULL, 1),
  ('module', 'internship',      'PKL dan prakerin',      75000,  19, '["administration"]', NULL, 1),
  ('module', 'parent_portal',   'Portal wali dan murid', 50000,  20, '["attendance"]',   NULL, 1),
  ('module', 'extracurricular', 'Ekstrakurikuler',       40000,  22, '[]',               NULL, 1),
  ('module', 'finance',         'Keuangan sekolah',      100000, 23, '[]',               NULL, 1),
  ('module', 'messaging',       'Notifikasi WhatsApp',   50000,  24, '[]',               NULL, 1),
  ('module', 'exams',           'Ujian dan bank soal',   75000,  25, '["grades"]',       NULL, 1)
ON CONFLICT (kind, key) DO UPDATE SET
  name = EXCLUDED.name, price_monthly = EXCLUDED.price_monthly, sort = EXCLUDED.sort,
  requires = EXCLUDED.requires, max_students = EXCLUDED.max_students, price_factor = EXCLUDED.price_factor;
--> statement-breakpoint
-- WhatsApp resmi dijual; item lain tidak diaktifkan paksa (staf boleh menyembunyikannya).
UPDATE catalog_item SET active = true WHERE kind = 'module' AND key = 'messaging';
--> statement-breakpoint
-- Jadwal pelajaran dan pengumuman menjadi modul inti: tidak dijual (nonaktif di katalog), hak akses lama dibiarkan.
INSERT INTO catalog_item (kind, key, name, price_monthly, sort, active) VALUES
  ('module', 'schedule', 'Jadwal pelajaran', 0, 13, false),
  ('module', 'announcements', 'Pengumuman dan agenda', 0, 21, false)
ON CONFLICT (kind, key) DO UPDATE SET active = false, price_monthly = 0;
--> statement-breakpoint
-- Penonaktifan fees/assessments (migrasi 0062) pernah dibatalkan diam-diam (di database dev keduanya aktif lagi):
-- penyebabnya pembantu uji pinDefaultCatalog yang menyetel active=true untuk semua item DEFAULT_CATALOG, termasuk
-- keduanya selagi masih ada di sana. Keduanya sudah keluar dari DEFAULT_CATALOG; nonaktifkan lagi di sini.
UPDATE catalog_item SET active = false WHERE kind = 'module' AND key IN ('fees', 'assessments');
--> statement-breakpoint
-- Modul inti tidak boleh ada di isi paket mana pun.
UPDATE plan_preset SET modules = COALESCE(
  (SELECT jsonb_agg(m) FROM jsonb_array_elements(modules) AS m WHERE (m #>> '{}') NOT IN ('schedule', 'announcements')),
  '[]'::jsonb
);
--> statement-breakpoint
-- Paket lama (starter/standard/pro) tanpa harga paket dan memuat modul yang kini inti atau tak dijual: digantikan
-- tiga paket baru. Hanya dinonaktifkan (tidak dihapus); paket buatan staf dengan kunci lain tidak disentuh.
UPDATE plan_preset SET active = false WHERE key IN ('starter', 'standard', 'pro');
--> statement-breakpoint
INSERT INTO plan_preset (key, name, description, modules, tier, sort, active, price_monthly) VALUES
  ('dasar', 'Dasar', 'Absensi dan portal wali.', '["attendance","parent_portal"]', 't300', 1, true, 249000),
  ('akademik', 'Akademik', 'Absensi, portal wali, nilai dan rapor, serta ujian.', '["attendance","parent_portal","grades","exams"]', 't300', 2, true, 399000),
  ('lengkap', 'Lengkap', 'Semua modul. PKL dan prakerin hanya bermakna untuk SMK; harga paket sama untuk semua sekolah.',
   '["attendance","parent_portal","grades","exams","finance","admissions","website","administration","internship","tahfidz","extracurricular","messaging"]', 't300', 3, true, 699000)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, modules = EXCLUDED.modules, tier = EXCLUDED.tier,
  sort = EXCLUDED.sort, active = true, price_monthly = EXCLUDED.price_monthly;
