# Privacy & Consent Architecture — JAS Funnel

## 1. Purpose

Document mandatory privacy boundaries, purpose-specific consent recording, and retention/deletion requirements (`JF-DATA-001`, `JF-SEC-001`).

Related: [DATA_COLLECTION_STRATEGY.md](DATA_COLLECTION_STRATEGY.md) | [DATABASE_SCHEMA.md](../02-architecture/DATABASE_SCHEMA.md)

## 2. Mandatory Privacy Boundaries

1. **No Mandatory Registration:** Full calculator access without sign-up.
2. **No Hidden Financial Collection:** Exact calculator inputs stay in the browser; never transmitted in analytics, URLs, logs, or error reports.
3. **No Fingerprinting:** No browser fingerprinting or hidden company-IP enrichment.
4. **No Preselected Checkboxes:** All optional permissions default to `false` (unchecked).
5. **Purpose Separation:** Separate consent flags for:
   - `REQUIREMENT_CONTACT` (required to submit a requirement)
   - `DIAGNOSTIC_ATTACHMENT` (optional, previewed)
   - `COMMUNITY_INTEREST` (optional)
   - `CONTRIBUTOR_INTEREST` (optional)
   - `PROVIDER_INTEREST` (optional)
   - `MARKETING_OPT_IN` (optional)
   - `THIRD_PARTY_INTRO` (optional, required before any external provider introduction)
6. **Immutable Auditability:** Every `consent_records` row stores `purpose`, `granted`, `notice_version`, `granted_at`, and optional `withdrawn_at`.

## 3. Retention & Deletion Policy (`UNVERIFIED` — Production Dependency)

- **Status:** Approved legal retention periods and deletion SLA text are **pending owner/legal review** (`UNVERIFIED`).
- **Technical Readiness:** Schema supports `withdrawn_at` timestamps and cascading/anonymized deletion routines per `contact_id` once retention windows are finalized.
- `/privacy` will clearly display the current notice version and note pending legal finalization if still in review at launch.
