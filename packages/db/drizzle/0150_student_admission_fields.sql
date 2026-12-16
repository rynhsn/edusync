-- Data Pelengkap Rapor pada murid: status dalam keluarga, anak ke-, sekolah asal, diterima di kelas dan tanggal.
ALTER TABLE "student" ADD COLUMN "family_status" text;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "child_order" integer;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "previous_school" text;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "admitted_class" text;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "admitted_on" date;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_child_order_ck" CHECK ("student"."child_order" is null or "student"."child_order" between 1 and 30);
