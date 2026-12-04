-- ==============================================================================
-- JAS Funnel — Initial PostgreSQL Schema Migration (0001_initial_schema.sql)
-- Matches docs/02-architecture/DATABASE_SCHEMA.md
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 3.1 tool_registry
CREATE TABLE IF NOT EXISTS tool_registry (
  id VARCHAR(32) PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  version VARCHAR(24) NOT NULL,
  status VARCHAR(24) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed canonical JAS Funnel entry so foreign keys resolve cleanly
INSERT INTO tool_registry (id, slug, name, version, status)
VALUES ('JAS-TOOL-001', 'funnel', 'JAS Funnel', '1.0.0', 'LIVE')
ON CONFLICT (id) DO NOTHING;

-- 3.2 business_contacts
CREATE TABLE IF NOT EXISTS business_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  designation VARCHAR(120),
  phone VARCHAR(40),
  company_website VARCHAR(255),
  industry VARCHAR(100),
  country VARCHAR(100),
  company_size VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_contacts_email
  ON business_contacts (email);

-- 3.3 business_requirements
CREATE TABLE IF NOT EXISTS business_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  contact_id UUID NOT NULL REFERENCES business_contacts(id) ON DELETE RESTRICT,
  source_tool_id VARCHAR(32) NOT NULL REFERENCES tool_registry(id) ON DELETE RESTRICT,
  tool_version VARCHAR(24) NOT NULL,
  category VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  products_services TEXT,
  target_customers TEXT,
  target_markets TEXT,
  budget_range VARCHAR(64),
  budget_currency VARCHAR(10),
  purchase_timeline VARCHAR(64),
  desired_outcome TEXT,
  diagnostic_summary JSONB,
  campaign_attribution JSONB,
  partner_referral VARCHAR(120),
  submission_hash VARCHAR(64),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING_VERIFICATION',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_requirements_contact_id
  ON business_requirements (contact_id);
CREATE INDEX IF NOT EXISTS idx_business_requirements_status
  ON business_requirements (status);
CREATE INDEX IF NOT EXISTS idx_business_requirements_submission_hash
  ON business_requirements (submission_hash);
CREATE INDEX IF NOT EXISTS idx_business_requirements_created_at
  ON business_requirements (created_at);

-- 3.4 network_interests
CREATE TABLE IF NOT EXISTS network_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES business_contacts(id) ON DELETE RESTRICT,
  interest_type VARCHAR(32) NOT NULL,
  linkedin_url VARCHAR(255),
  expertise_industries JSONB NOT NULL DEFAULT '[]'::jsonb,
  geographic_coverage JSONB NOT NULL DEFAULT '[]'::jsonb,
  opportunity_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  capabilities_summary TEXT,
  min_engagement_value VARCHAR(64),
  commercial_preferences TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'REGISTERED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_network_interests_contact_id
  ON network_interests (contact_id);
CREATE INDEX IF NOT EXISTS idx_network_interests_type
  ON network_interests (interest_type);

-- 3.5 consent_records
CREATE TABLE IF NOT EXISTS consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES business_contacts(id) ON DELETE RESTRICT,
  requirement_id UUID REFERENCES business_requirements(id) ON DELETE SET NULL,
  purpose VARCHAR(64) NOT NULL,
  granted BOOLEAN NOT NULL,
  notice_version VARCHAR(32) NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consent_records_contact_id
  ON consent_records (contact_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_requirement_id
  ON consent_records (requirement_id);

-- 3.6 tool_events
CREATE TABLE IF NOT EXISTS tool_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id VARCHAR(32) NOT NULL REFERENCES tool_registry(id) ON DELETE RESTRICT,
  event_name VARCHAR(64) NOT NULL,
  session_nonce VARCHAR(64),
  attribution JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tool_events_tool_id_event_name
  ON tool_events (tool_id, event_name);
CREATE INDEX IF NOT EXISTS idx_tool_events_created_at
  ON tool_events (created_at);

-- 3.7 research_contributions (zero PII / no contact_id or requirement_id)
CREATE TABLE IF NOT EXISTS research_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id VARCHAR(32) NOT NULL REFERENCES tool_registry(id) ON DELETE RESTRICT,
  industry VARCHAR(100),
  company_size_band VARCHAR(32),
  market VARCHAR(100),
  deal_value_band VARCHAR(32),
  revenue_gap_band VARCHAR(32),
  qualification_rate_band VARCHAR(32),
  win_rate_band VARCHAR(32),
  sales_team_size_band VARCHAR(32),
  primary_bottleneck VARCHAR(64),
  notice_version VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_research_contributions_tool_id
  ON research_contributions (tool_id);

-- 3.8 requirement_reviews
CREATE TABLE IF NOT EXISTS requirement_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id UUID NOT NULL REFERENCES business_requirements(id) ON DELETE CASCADE,
  reviewer_ref VARCHAR(120) NOT NULL,
  previous_status VARCHAR(32) NOT NULL,
  new_status VARCHAR(32) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requirement_reviews_requirement_id
  ON requirement_reviews (requirement_id);
