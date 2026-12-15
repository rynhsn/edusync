-- Kehadiran rapor (sakit, izin, tanpa keterangan) yang diisi tangan bila absensi harian belum berjalan baik.
ALTER TABLE "report_card" ADD COLUMN "attendance_sick" integer;--> statement-breakpoint
ALTER TABLE "report_card" ADD COLUMN "attendance_excused" integer;--> statement-breakpoint
ALTER TABLE "report_card" ADD COLUMN "attendance_absent" integer;--> statement-breakpoint
ALTER TABLE "report_card" ADD CONSTRAINT "report_card_attendance_ck" CHECK (("report_card"."attendance_sick" is null and "report_card"."attendance_excused" is null and "report_card"."attendance_absent" is null) or ("report_card"."attendance_sick" >= 0 and "report_card"."attendance_excused" >= 0 and "report_card"."attendance_absent" >= 0));
