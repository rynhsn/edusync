-- Tautkan WhatsApp tanpa QR: pengguna mengisi nomor sekolah (`pairing_phone`), worker meminta kode tautan 8 karakter
-- (`pairing_code`) yang diketik di ponsel lewat Perangkat tertaut. Kosong = alur QR seperti sebelumnya.
-- CATATAN JURNAL: `when` manual lebih besar dari 0135 (1800063000000): 0136 = 1800149400000.

ALTER TABLE "wa_account" ADD COLUMN "pairing_phone" text;
--> statement-breakpoint
ALTER TABLE "wa_account" ADD COLUMN "pairing_code" text;
--> statement-breakpoint
ALTER TABLE "wa_account" ADD CONSTRAINT "wa_account_pairing_phone_ck" CHECK ("pairing_phone" IS NULL OR "pairing_phone" ~ '^62[0-9]{8,13}$');
