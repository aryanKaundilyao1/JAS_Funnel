-- JAS Tools — Authentication, Visitor Profiles, Activity & Account-Scoped Consents
-- Preserves existing 9 tables and historical rows cleanly.

CREATE TABLE IF NOT EXISTS toolkit_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_provider VARCHAR(32) NOT NULL,
  provider_user_id VARCHAR(128) NOT NULL,
  email VARCHAR(255) NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  account_status VARCHAR(32) NOT NULL DEFAULT 'PROFILE_INCOMPLETE',
  profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
  staff_role VARCHAR(32) NOT NULL DEFAULT 'NONE',
  last_authenticated_at TIMESTAMPTZ,
  last_active_at TIMESTAMPTZ,
  deletion_requested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_toolkit_users_provider_id
  ON toolkit_users (auth_provider, provider_user_id);

CREATE INDEX IF NOT EXISTS idx_toolkit_users_email
  ON toolkit_users (email);

CREATE INDEX IF NOT EXISTS idx_toolkit_users_status
  ON toolkit_users (account_status);

CREATE INDEX IF NOT EXISTS idx_toolkit_users_created_at
  ON toolkit_users (created_at);

CREATE TABLE IF NOT EXISTS toolkit_user_profiles (
  user_id UUID PRIMARY KEY REFERENCES toolkit_users(id) ON DELETE CASCADE,
  full_name VARCHAR(160) NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  designation VARCHAR(120) NOT NULL,
  phone VARCHAR(40),
  country VARCHAR(100),
  industry VARCHAR(100),
  terms_accepted_version VARCHAR(32) NOT NULL,
  terms_accepted_at TIMESTAMPTZ NOT NULL,
  privacy_acknowledged_version VARCHAR(32) NOT NULL,
  privacy_acknowledged_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS toolkit_user_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES toolkit_users(id) ON DELETE CASCADE,
  tool_id VARCHAR(32) NOT NULL REFERENCES tool_registry(id) ON DELETE RESTRICT,
  activity_type VARCHAR(48) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_toolkit_user_activities_user_created
  ON toolkit_user_activities (user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_toolkit_user_activities_tool_type
  ON toolkit_user_activities (tool_id, activity_type);

ALTER TABLE business_requirements
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES toolkit_users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_business_requirements_user_id
  ON business_requirements (user_id);

ALTER TABLE consent_records
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES toolkit_users(id) ON DELETE SET NULL;

ALTER TABLE consent_records
  ALTER COLUMN contact_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_consent_records_user_id
  ON consent_records (user_id);
