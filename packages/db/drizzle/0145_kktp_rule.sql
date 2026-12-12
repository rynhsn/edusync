-- Aturan KKTP: satu wadah (nama + kriteria) yang diterapkan ke banyak mapel dan tingkat sekaligus. Barisnya tetap per
-- (mapel, tingkat) agar pemecah KKM dan salinan beku tidak berubah; rule_id mengelompokkan baris satu aturan.
ALTER TABLE "achievement_criteria" ADD COLUMN "rule_id" uuid;
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD COLUMN "rule_name" text;
--> statement-breakpoint
ALTER TABLE "achievement_criteria" ADD CONSTRAINT "achievement_criteria_rule_ck" CHECK (
  ("rule_id" IS NULL AND "rule_name" IS NULL)
  OR ("rule_id" IS NOT NULL AND "objective_id" IS NULL AND char_length("rule_name") BETWEEN 1 AND 120)
);
--> statement-breakpoint
CREATE INDEX "achievement_criteria_rule_idx" ON "achievement_criteria" ("school_id", "rule_id") WHERE "rule_id" IS NOT NULL;
--> statement-breakpoint
-- Gabungkan salinan KKTP angka yang sama persis (dibuat sekaligus untuk banyak mapel) menjadi satu aturan per cakupan.
WITH grp AS (
  SELECT school_id, level_code, program_id, threshold, predicate_a, predicate_b, predicate_c, note, active,
    gen_random_uuid() AS rule_id
  FROM achievement_criteria
  WHERE objective_id IS NULL AND mode = 'numeric' AND rule_id IS NULL
  GROUP BY school_id, level_code, program_id, threshold, predicate_a, predicate_b, predicate_c, note, active
  HAVING count(*) > 1
)
UPDATE achievement_criteria c
SET rule_id = g.rule_id,
  rule_name = left(
    'KKTP ' || coalesce('kelas ' || c.level_code, 'semua kelas')
      || coalesce(' · ' || (SELECT p.name FROM program p WHERE p.id = c.program_id), '')
      || coalesce(' (' || rtrim(rtrim(c.threshold::text, '0'), '.') || ')', ''),
    120)
FROM grp g
WHERE c.objective_id IS NULL AND c.mode = 'numeric' AND c.rule_id IS NULL
  AND c.school_id = g.school_id
  AND c.level_code IS NOT DISTINCT FROM g.level_code
  AND c.program_id IS NOT DISTINCT FROM g.program_id
  AND c.threshold IS NOT DISTINCT FROM g.threshold
  AND c.predicate_a IS NOT DISTINCT FROM g.predicate_a
  AND c.predicate_b IS NOT DISTINCT FROM g.predicate_b
  AND c.predicate_c IS NOT DISTINCT FROM g.predicate_c
  AND c.note IS NOT DISTINCT FROM g.note
  AND c.active = g.active;
