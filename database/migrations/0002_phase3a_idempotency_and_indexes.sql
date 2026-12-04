-- ==============================================================================
-- JAS Funnel — Additive Migration 0002: Phase 3A Idempotency, Network & Research
-- ==============================================================================

ALTER TABLE business_requirements
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS idx_business_requirements_idempotency_key
  ON business_requirements(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE network_interests
  ADD COLUMN IF NOT EXISTS reference_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS contribution_preferences TEXT,
  ADD COLUMN IF NOT EXISTS preferred_customer_types TEXT,
  ADD COLUMN IF NOT EXISTS target_markets TEXT,
  ADD COLUMN IF NOT EXISTS submission_hash VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS idx_network_interests_reference_code
  ON network_interests(reference_code)
  WHERE reference_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_network_interests_submission_hash
  ON network_interests(submission_hash);

ALTER TABLE consent_records
  ADD COLUMN IF NOT EXISTS source_tool_id VARCHAR(32);

ALTER TABLE research_contributions
  ADD COLUMN IF NOT EXISTS tool_version VARCHAR(24),
  ADD COLUMN IF NOT EXISTS currency VARCHAR(10),
  ADD COLUMN IF NOT EXISTS meeting_volume_band VARCHAR(32);
