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
- **Technical Readiness (Phase 4 Backend):**
  - **Implemented & Unit-Verified:**
    - `src/lib/consent/service.ts` (`buildRequirementConsentRecords`, `buildConsentRecord`, `withdrawConsent`, `requestContactDeletion`) writes 7 independent, immutable `consent_records` rows per requirement submission with `source_tool_id` and `notice_version`.
    - `src/lib/consent/withdrawal.ts` (`executeConsentWithdrawal`, `executeRequirementWithdrawal`, `executeContactCorrection`, `executeAuthorizedDeletionRequest`, `OPTIONAL_CONSENT_PURPOSES`) enforces `requireOperatorContext` and preserves requirement/audit history when optional consent is withdrawn.
    - `src/lib/consent/retention.ts` (`RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"`, `evaluateRecordRetention`, `autoPurgePermitted: false`) prevents automated purging and ensures optional consent withdrawal never erases valid `business_requirements` (verified by `src/tests/unit/retention-and-jas-adapter.test.ts`).
  - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** Live DB writes to `consent_records` and integration tests remain `UNVERIFIED` until `DATABASE_URL` is configured (macOS Homebrew: `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, `.env.local` `DATABASE_URL`).
  - **Blocked / Deferred:** Final retention periods, deletion SLA copy on `/privacy`, and automated erasure jobs remain `UNVERIFIED` (`PENDING_LEGAL_POLICY`) pending owner/legal approval.
