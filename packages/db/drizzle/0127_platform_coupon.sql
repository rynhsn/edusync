-- Kupon langganan platform + penebusannya. Aditif, tanpa data awal. Hanya peran platform (seperti tabel penagihan lain).
-- CATATAN JURNAL: `when` manual lebih besar dari 0126 (1799199000000): 0127 = 1799285400000.

CREATE TABLE "coupon" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
  "code" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "kind" text NOT NULL,
  "value" integer NOT NULL,
  "max_discount" integer,
  "applies_to" text DEFAULT 'both' NOT NULL,
  "tiers" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "starts_at" timestamp with time zone,
  "ends_at" timestamp with time zone,
  "quota_total" integer,
  "quota_per_holder" integer,
  "used_count" integer DEFAULT 0 NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_by" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "coupon_code_unique" UNIQUE ("code"),
  CONSTRAINT "coupon_kind_ck" CHECK ("kind" IN ('percent', 'fixed')),
  CONSTRAINT "coupon_applies_to_ck" CHECK ("applies_to" IN ('registration', 'renewal', 'both')),
  CONSTRAINT "coupon_code_ck" CHECK ("code" = upper("code") AND "code" ~ '^[A-Z0-9_-]{3,40}$'),
  CONSTRAINT "coupon_value_ck" CHECK (("kind" = 'percent' AND "value" BETWEEN 1 AND 100) OR ("kind" = 'fixed' AND "value" > 0)),
  CONSTRAINT "coupon_max_discount_ck" CHECK ("max_discount" IS NULL OR "max_discount" > 0),
  CONSTRAINT "coupon_quota_ck" CHECK ("quota_total" IS NULL OR "used_count" <= "quota_total"),
  CONSTRAINT "coupon_quota_per_holder_ck" CHECK ("quota_per_holder" IS NULL OR "quota_per_holder" > 0),
  CONSTRAINT "coupon_used_ck" CHECK ("used_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "coupon_redemption" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
  "coupon_id" uuid NOT NULL REFERENCES "coupon"("id"),
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "foundation_id" uuid REFERENCES "foundation"("id"),
  "invoice_id" uuid NOT NULL REFERENCES "invoice"("id"),
  "amount" integer NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "released_at" timestamp with time zone,
  CONSTRAINT "coupon_redemption_invoice_id_unique" UNIQUE ("invoice_id"),
  CONSTRAINT "coupon_redemption_status_ck" CHECK ("status" IN ('active', 'released')),
  CONSTRAINT "coupon_redemption_amount_ck" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE INDEX "coupon_redemption_coupon_idx" ON "coupon_redemption" USING btree ("coupon_id");
--> statement-breakpoint
REVOKE ALL ON coupon FROM edusync_app;
--> statement-breakpoint
REVOKE ALL ON coupon_redemption FROM edusync_app;
--> statement-breakpoint
ALTER TABLE coupon ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE coupon FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE coupon_redemption ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE coupon_redemption FORCE ROW LEVEL SECURITY;
