-- JAS Funnel — Owner Feedback Closure: Durable Requirement Entry-Point Attribution
-- Nullable so historical records with unknown original entry point remain NULL (never fabricated).

ALTER TABLE business_requirements
  ADD COLUMN IF NOT EXISTS submission_entry_point VARCHAR(32);

CREATE INDEX IF NOT EXISTS idx_business_requirements_entry_point
  ON business_requirements (submission_entry_point);
