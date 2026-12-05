-- Sekolah bisa mematikan modul berbayar miliknya tanpa menunggu langganan berakhir. Baris = modul dimatikan.
-- Kebijakan baca entitlement untuk peran aplikasi menyembunyikan modul yang dimatikan, sehingga menu, portal, rute API,
-- dan halaman publik ikut menganggap modul tidak aktif. Peran platform (BYPASSRLS) tetap melihat semua entitlement,
-- jadi penagihan tidak berubah. Data modul tidak dihapus. CATATAN JURNAL: `when` 0137 = 1800235700000.

CREATE TABLE "school_module_off" (
  "school_id" uuid NOT NULL REFERENCES "school"("id"),
  "module_key" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "school_module_off_pk" PRIMARY KEY ("school_id", "module_key")
);
--> statement-breakpoint
ALTER TABLE school_module_off ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE school_module_off FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON school_module_off
  USING (school_id = ANY (app_school_ids()))
  WITH CHECK (school_id = ANY (app_school_ids()));
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON school_module_off TO edusync_app;
--> statement-breakpoint
DROP POLICY tenant_read ON entitlement;
--> statement-breakpoint
CREATE POLICY tenant_read ON entitlement FOR SELECT
  USING (
    school_id = ANY (app_school_ids())
    AND NOT EXISTS (
      SELECT 1 FROM school_module_off o
      WHERE o.school_id = entitlement.school_id AND o.module_key = entitlement.module_key
    )
  );
