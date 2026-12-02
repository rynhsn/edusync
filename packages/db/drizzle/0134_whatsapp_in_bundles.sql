-- Notifikasi WhatsApp menjadi unggulan: ikut paket Dasar dan Akademik (harga paket tetap).
UPDATE plan_preset SET
  modules = modules || '["messaging"]'::jsonb,
  description = CASE key
    WHEN 'dasar' THEN 'Absensi, portal wali, dan notifikasi WhatsApp.'
    WHEN 'akademik' THEN 'Absensi, portal wali, notifikasi WhatsApp, nilai dan rapor, serta ujian.'
  END
WHERE key IN ('dasar', 'akademik') AND NOT modules ? 'messaging';
