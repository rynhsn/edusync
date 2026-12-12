-- Elemen CP (mis. "Bilangan", "Proses bisnis menyeluruh"); null = CP tanpa elemen.
ALTER TABLE "learning_outcome" ADD COLUMN "element" text;
ALTER TABLE "learning_outcome" ADD CONSTRAINT "learning_outcome_element_ck" CHECK ("element" IS NULL OR char_length("element") BETWEEN 1 AND 120);
