-- ==============================================================================
-- JAS Funnel — Additive Migration 0003: Phase 6 Distributed Rate Limit Buckets
-- ==============================================================================

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key VARCHAR(128) PRIMARY KEY,
  request_count INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset_at
  ON rate_limit_buckets (reset_at);
