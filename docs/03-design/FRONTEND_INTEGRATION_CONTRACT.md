# Frontend Integration Contract — JAS Funnel (`JAS-TOOL-001`)

> **Status:** Implemented & Unit-Verified (API Routes + Zod Contracts + Phase 3B Client SDK & Hooks + Phase 3C Visualization Data/Hook Layer) | **Public UI Pages:** NOT IMPLEMENTED — AWAITING STITCH | **Live PostgreSQL & Browser E2E:** UNVERIFIED  
> **Scope:** Authoritative frontend-to-backend integration contract for Phase 3A, Phase 3B (design-independent clients/hooks), Phase 3C (visualization data/compatibility/export/hook layer), and Phase 4 (Stitch UI implementation).

---

## 1. Global API Conventions

### Base Envelope

All JSON API routes (except `GET /api/health`) use the canonical envelope from `src/lib/api/response.ts`:

- **Success (`200` / `201`):**
  ```json
  {
    "ok": true,
    "data": {},
    "requestId": "req_...",
    "timestamp": "2026-12-04T12:00:00.000Z"
  }
  ```
- **Error (`400` / `409` / `413` / `415` / `429` / `500` / `503`):**
  ```json
  {
    "ok": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Request validation failed.",
      "details": {
        "email": ["Valid email address is required"]
      }
    },
    "requestId": "req_...",
    "timestamp": "2026-12-04T12:00:00.000Z"
  }
  ```

### Standard Request Guards (All `POST` Endpoints)

| Guard         | Requirement                                                                                    | Failure Status & Code                           |
| :------------ | :--------------------------------------------------------------------------------------------- | :---------------------------------------------- |
| Media Type    | `Content-Type: application/json`                                                               | `415` `UNSUPPORTED_MEDIA_TYPE`                  |
| Payload Size  | `<= 65536` bytes (64 KB, `MAX_JSON_PAYLOAD_BYTES`)                                             | `413` `PAYLOAD_TOO_LARGE`                       |
| JSON Syntax   | Valid JSON object                                                                              | `400` `INVALID_JSON`                            |
| Honeypot      | `honeypot` field must be omitted or `""` (on `/api/requirements` and `/api/network/interests`) | `400` `VALIDATION_ERROR` / `INVALID_SUBMISSION` |
| Rate Limiting | Sliding window per client IP (in-memory store; resets on instance restart)                     | `429` `RATE_LIMITED`                            |
| Persistence   | `DATABASE_URL` configured and PostgreSQL reachable                                             | `503` `DATABASE_UNAVAILABLE`                    |

---

## 2. Endpoint Contracts

### 2.1 `POST /api/requirements` — Universal Commercial Requirement Intake

**Rate Limit:** `5` requests per `15 minutes` per IP (`RATE_LIMITS.REQUIREMENTS_POST`). Returns `Retry-After` header on `429`.

**Idempotency:**

- Frontend SHOULD generate a UUID per form submission attempt (e.g., `crypto.randomUUID()`, 8–128 chars) and pass it via the `Idempotency-Key` HTTP header (or `idempotencyKey` body field; header takes precedence if both are provided).
- Replaying the same `Idempotency-Key` with an identical payload returns **`200 OK`** with the original `referenceCode` and `status`.
- Replaying the same `Idempotency-Key` with a different payload returns **`409 Conflict`** (`IDEMPOTENCY_CONFLICT`).
- Submitting an identical normalized payload without an idempotency key within the `15-minute` cooldown (`DUPLICATE_COOLDOWN_MS`) returns **`409 Conflict`** (`DUPLICATE_SUBMISSION`).

**Required Fields:**

- `fullName` (`string`, 2–160 chars)
- `email` (`string`, valid email, max 255 chars)
- `companyName` (`string`, 2–200 chars)
- `requirementCategory` (enum: `"Customer acquisition"`, `"Lead generation"`, `"Qualified meeting generation"`, `"Marketing services"`, `"CRM and sales software"`, `"Software development"`, `"Recruitment"`, `"Suppliers and procurement"`, `"Business partnerships"`, `"Business consulting"`, `"Funding connections"`, `"Other commercial requirements"`)
- `requirementDescription` (`string`, 10–4000 chars)
- `sourceToolId` (`string`, 1–32 chars, must exist in `src/config/tools.ts`, e.g., `"JAS-TOOL-001"`)
- `toolVersion` (`string`, 1–24 chars, e.g., `"1.0.0"`)
- `consents`:
  - `requirementContact`: **must be `true`** (mandatory)
  - `noticeVersion` (`string`, 1–32 chars, e.g., `"2026-01"`)
  - Optional booleans (all default to `false` and **MUST NOT** be preselected in UI):
    `diagnosticAttachment`, `communityInterest`, `contributorInterest`, `providerInterest`, `marketingOptIn`, `thirdPartyIntro`

**Optional Fields:**

- `designation` (max 120), `phone` (max 40), `companyWebsite` (valid URL or `""`, max 255), `industry` (max 100), `country` (max 100), `companySize` (max 64)
- `productsServices` (max 1000), `targetCustomers` (max 1000), `targetMarkets` (max 1000), `budgetRange` (max 64), `budgetCurrency` (`"USD" | "INR" | "GBP" | "EUR"`), `purchaseTimeline` (max 64), `desiredOutcome` (max 1500)
- `diagnosticSummary` (strict object; **only allowed when `consents.diagnosticAttachment === true`**)
- `campaignAttribution`: `{ utmSource?, utmMedium?, utmCampaign?, referrerDomain? }`
- `partnerReferral` (max 120), `idempotencyKey` (8–128 chars), `honeypot` (`""`), `turnstileToken` (max 2048)

**Example Request (Fictional):**

```json
{
  "fullName": "Asha Verma",
  "email": "asha.verma@northstar-logistics.example.com",
  "companyName": "Northstar Logistics",
  "designation": "VP of Revenue",
  "requirementCategory": "Qualified meeting generation",
  "requirementDescription": "Looking for an outbound B2B partner to book 25 qualified enterprise meetings per quarter in North America.",
  "budgetCurrency": "USD",
  "purchaseTimeline": "1-3 months",
  "sourceToolId": "JAS-TOOL-001",
  "toolVersion": "1.0.0",
  "diagnosticSummary": {
    "toolId": "JAS-TOOL-001",
    "calculationVersion": "1.0.0",
    "reportingPeriod": "quarterly",
    "currency": "USD",
    "selectedMode": "gap",
    "bottleneckCategories": ["INSUFFICIENT_MEETING_VOLUME"],
    "revenueGapBand": "USD 50k-250k",
    "meetingRequirementBand": "100-249 meetings",
    "dealValueBand": "USD 5k-25k",
    "selectedActionTitles": ["Increase booked meeting capacity"]
  },
  "honeypot": "",
  "consents": {
    "requirementContact": true,
    "diagnosticAttachment": true,
    "communityInterest": false,
    "contributorInterest": false,
    "providerInterest": false,
    "marketingOptIn": false,
    "thirdPartyIntro": false,
    "noticeVersion": "2026-01"
  }
}
```

**Example Response (`201 Created` or `200 OK` on idempotent replay):**

```json
{
  "ok": true,
  "data": {
    "referenceCode": "REQ-2026-A1B2C3",
    "status": "PENDING_VERIFICATION",
    "message": "Your commercial requirement has been recorded and is pending verification."
  },
  "requestId": "req_8f31a2c0",
  "timestamp": "2026-12-04T12:00:00.000Z"
}
```

**Error Codes:** `400` (`VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_BODY`, `INVALID_SOURCE_TOOL`), `409` (`IDEMPOTENCY_CONFLICT`, `DUPLICATE_SUBMISSION`), `413` (`PAYLOAD_TOO_LARGE`), `415` (`UNSUPPORTED_MEDIA_TYPE`), `429` (`RATE_LIMITED`), `500` (`INTERNAL_ERROR`), `503` (`DATABASE_UNAVAILABLE`).

---

### 2.2 `POST /api/network/interests` — Community, Contributor & Service Provider Registration

**Rate Limit:** `5` requests per `15 minutes` per IP (`RATE_LIMITS.NETWORK_INTERESTS_POST`).

**Required Fields:**

- `interestType`: `"COMMUNITY" | "CONTRIBUTOR" | "SERVICE_PROVIDER"`
- `fullName` (`string`, 2–160), `email` (`string`, email, max 255), `companyName` (`string`, 2–200)
- `guidelinesAccepted`: **must be `true`**
- `noticeVersion` (`string`, 1–32)

**Optional Fields:**

- `designation` (max 120), `phone` (max 40), `linkedinUrl` (valid URL or `""`, max 255)
- `expertiseIndustries` (`string[]`, max 20 items, each 1–80 chars, default `[]`)
- `geographicCoverage` (`string[]`, max 20 items, each 1–80 chars, default `[]`)
- `opportunityCategories` (`string[]`, max 20 items, each 1–80 chars, default `[]`)
- `capabilitiesSummary` (max 2000), `contributionPreferences` (max 1000), `preferredCustomerTypes` (max 500), `targetMarkets` (max 500), `minEngagementValue` (max 64), `commercialPreferences` (max 1000), `sourceToolId` (max 32), `honeypot` (`""`), `turnstileToken` (max 2048)

**Example Request (Fictional):**

```json
{
  "interestType": "SERVICE_PROVIDER",
  "fullName": "Rohan Mehta",
  "email": "rohan@meridian-growth.example.com",
  "companyName": "Meridian Growth Partners",
  "expertiseIndustries": ["B2B SaaS", "Logistics"],
  "geographicCoverage": ["North America", "UK"],
  "opportunityCategories": ["Qualified meeting generation"],
  "capabilitiesSummary": "Dedicated outbound SDR pods for mid-market SaaS.",
  "guidelinesAccepted": true,
  "noticeVersion": "2026-01",
  "honeypot": ""
}
```

**Example Response (`201 Created`):**

```json
{
  "ok": true,
  "data": {
    "referenceCode": "NET-2026-4D5E6F",
    "interestType": "SERVICE_PROVIDER",
    "status": "REGISTERED",
    "message": "Your network interest registration has been recorded."
  },
  "requestId": "req_9a12b3c4",
  "timestamp": "2026-12-04T12:05:00.000Z"
}
```

**Error Codes:** `400` (`VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_REQUEST_BODY`, `INVALID_SUBMISSION`), `409` (`DUPLICATE_SUBMISSION`), `413` (`PAYLOAD_TOO_LARGE`), `415` (`UNSUPPORTED_MEDIA_TYPE`), `429` (`RATE_LIMITED`), `500` (`INTERNAL_ERROR`), `503` (`DATABASE_UNAVAILABLE`).

---

### 2.3 `POST /api/research` — Voluntary Banded Research Contribution

**Rate Limit:** `10` requests per `15 minutes` per IP (`RATE_LIMITS.RESEARCH_POST`).

**Privacy Rule:** Strictly anonymous and banded. No PII (`email`, `fullName`, `companyName`, `phone`) or raw exact calculator figures may be included. Server enforces `ResearchPrivacyViolationError` (`400 PRIVACY_VIOLATION`).

**Required Fields:**

- `toolId` (`string`, 1–32, must be a registered tool)
- `noticeVersion` (`string`, 1–32)
- `researchConsent`: **must be `true`**

**Optional Banded Fields:**

- `toolVersion` (max 24), `currency` (`"USD" | "INR" | "GBP" | "EUR"`), `industry` (max 100), `companySizeBand` (max 32), `market` (max 100), `dealValueBand` (max 32), `revenueGapBand` (max 32), `meetingVolumeBand` (max 32), `qualificationRateBand` (max 32), `winRateBand` (max 32), `salesTeamSizeBand` (max 32), `primaryBottleneck` (max 64)

**Example Request (Fictional):**

```json
{
  "toolId": "JAS-TOOL-001",
  "toolVersion": "1.0.0",
  "currency": "USD",
  "industry": "B2B SaaS",
  "companySizeBand": "51-200",
  "dealValueBand": "USD 5k-25k",
  "revenueGapBand": "USD 50k-250k",
  "meetingVolumeBand": "100-249 meetings",
  "primaryBottleneck": "INSUFFICIENT_MEETING_VOLUME",
  "researchConsent": true,
  "noticeVersion": "2026-01"
}
```

**Example Response (`201 Created`):**

```json
{
  "ok": true,
  "data": {
    "accepted": true,
    "message": "Thank you for contributing anonymized benchmark data."
  },
  "requestId": "req_3c4d5e6f",
  "timestamp": "2026-12-04T12:10:00.000Z"
}
```

**Error Codes:** `400` (`VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_REQUEST_BODY`, `INVALID_TOOL`, `PRIVACY_VIOLATION`), `413`, `415`, `429`, `500`, `503`.

---

### 2.4 `POST /api/events` — Privacy-Safe Usage Analytics

**Rate Limit:** `60` requests per `1 minute` per IP (`RATE_LIMITS.EVENTS_POST`).

**Allowlisted `eventName` Enum:**
`tool_viewed`, `calculator_started`, `calculator_completed`, `scenario_changed`, `report_exported`, `requirement_form_started`, `requirement_submitted`, `research_contribution_submitted`, `community_link_clicked`, `contributor_interest_submitted`, `provider_interest_submitted`, `visualization_changed`, `scenario_comparison_viewed`, `chart_exported`.

**Privacy Rule:** `FORBIDDEN_ANALYTICS_KEYS` blocks any PII or exact calculator financial/funnel fields (`email`, `fullName`, `companyName`, `targetRevenue`, `expectedRevenue`, `averageDealValue`, `prospects`, `bookedMeetings`, `attendedMeetings`, `qualifiedOpportunities`, `wonDeals`, `description`, etc.).

**Example Request:**

```json
{
  "toolId": "JAS-TOOL-001",
  "eventName": "calculator_completed",
  "sessionNonce": "sess_abc123",
  "metadata": {
    "reportingPeriod": "quarterly",
    "currency": "USD",
    "mode": "gap",
    "hasDiagnostics": true
  }
}
```

**Example Response (`201 Created`):**

```json
{
  "ok": true,
  "data": { "recorded": true },
  "requestId": "req_7e8f9a0b",
  "timestamp": "2026-12-04T12:12:00.000Z"
}
```

**Error Codes:** `400` (`VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_REQUEST_BODY`, `INVALID_TOOL`, `PRIVACY_VIOLATION`), `413`, `415`, `429`, `500`, `503`.

---

### 2.5 `GET /api/tools` — Public Tool Registry

Returns only publicly approved tools (`status` in `LIVE` or `BETA` and `isPublic === true`).

**Example Response (`200 OK`):**

```json
{
  "ok": true,
  "data": {
    "tools": [
      {
        "id": "JAS-TOOL-001",
        "slug": "sales-funnel-calculator",
        "canonicalRoute": "/funnel",
        "name": "JAS Funnel",
        "version": "1.0.0",
        "status": "LIVE",
        "isPublic": true,
        "category": "SALES_AND_REVENUE"
      }
    ]
  },
  "requestId": "req_11223344",
  "timestamp": "2026-12-04T12:15:00.000Z"
}
```

---

### 2.6 `GET /api/health` — Service & Database Readiness Probe

Does not use the standard `okResponse` envelope; returns `HealthResponse` directly.

**Example Response (`200 OK` when DB available, `503 Service Unavailable` when DB unavailable):**

```json
{
  "status": "ok",
  "service": "jas-funnel",
  "database": "available",
  "timestamp": "2026-12-04T12:16:00.000Z"
}
```

---

## 3. Mandatory Frontend UX & Privacy Rules

1. **No Preselected Optional Consent Checkboxes:**
   - On `/requirements` (and any intake modal/drawer), only `requirementContact` is mandatory.
   - `diagnosticAttachment`, `communityInterest`, `contributorInterest`, `providerInterest`, `marketingOptIn`, and `thirdPartyIntro` MUST default to `false` (unchecked).
2. **Diagnostic Attachment Preview Workflow:**
   - When a user clicks "Submit Requirement" from `/funnel`, the browser calls `generateSafeDiagnosticSummary(...)` (from `@/lib/calculator`) to produce a banded `SafeDiagnosticSummary` — never raw financial inputs or funnel counts.
   - The UI MUST render a visible preview of the exact banded summary (`revenueGapBand`, `meetingRequirementBand`, `dealValueBand`, `bottleneckCategories`, `selectedActionTitles`) before submission.
   - `diagnosticSummary` MUST ONLY be included in the `POST /api/requirements` payload if the user explicitly checks `consents.diagnosticAttachment = true`. Otherwise omit `diagnosticSummary`.
3. **Genuine `/thank-you` Confirmation Gating:**
   - Never navigate to `/thank-you` or show a confirmation banner on optimistic client state, network failure, or `4xx`/`5xx` responses.
   - Only navigate to `/thank-you` after `POST /api/requirements` (or `POST /api/network/interests`) resolves with `ok: true` and a non-empty `data.referenceCode`.
   - Persist only non-PII confirmation metadata (`{ submissionType, referenceCode, status, submittedAt }`) via `saveConfirmationContext` / `readConfirmationContext` in `src/lib/client/a11y.ts` (`sessionStorage` + in-memory fallback) — never persist PII in `localStorage` or URLs.

---

## 4. Phase 3B Browser Clients & React Hooks (Implemented & Unit-Verified)

- **Browser Clients (`src/lib/client/`):**
  - `api.ts`: `postJson`, `getJson`, `ApiClientError` (maps `400`, `409`, `413`, `415`, `429`, `500`, `503`, and network/abort errors).
  - `requirements.ts`: `submitRequirement(payload, idempotencyKey, signal?)` (sends `Idempotency-Key` header + body field to `POST /api/requirements`).
  - `network.ts`: `submitNetworkInterest(payload, signal?)` (`POST /api/network/interests`).
  - `research.ts`: `submitResearchContribution(payload, signal?)` (`POST /api/research`).
  - `analytics.ts`: `trackToolEvent(payload)` (non-throwing, deduplicates `tool_viewed` per session key).
  - `report-export.ts`: `formatSalesPlanText(analysis, input)` (pure-TS Copy Sales Plan formatter with disclaimer and attribution).
  - `a11y.ts`: `buildFieldErrorId`, `buildFieldDescriptionId`, `prefersReducedMotion`, `saveConfirmationContext`, `readConfirmationContext`, `clearConfirmationContext`.
- **React Hooks (`src/hooks/`):**
  - `use-calculator.ts`: `useCalculator` (browser-side state, opt-in `localStorage` under `jas_funnel_state_v1`, safe diagnostic handoff).
  - `use-scenarios.ts`: `useScenarios` (non-mutating baseline + scenario simulation).
  - `use-submission.ts`: `useSubmission` (idempotency key lifecycle & retry safety).
  - `use-requirement-form.ts`: `useRequirementForm` (7-purpose consent state defaulting to `false`, Zod field errors, `saveConfirmationContext`).
  - `use-network-form.ts`: `useNetworkForm` (`COMMUNITY` / `CONTRIBUTOR` / `SERVICE_PROVIDER` form controller).
  - `use-research-contribution.ts`: `useResearchContribution` (explicit `researchConsent: false` default, banded preview).
  - `use-visualization.ts`: `useVisualization` (local-only UI preferences under `jas_funnel_viz_prefs_v1`, compatibility resolution, fullscreen toggle, and privacy-safe `visualization_changed` / `scenario_comparison_viewed` / `chart_exported` emitters).
- **Phase 3C Visualization Layer (`src/lib/visualization/` & `src/types/visualization.ts`):**
  - `registry.ts`, `compatibility.ts`, `funnel-data.ts`, `comparison-data.ts`, `revenue-data.ts`, `pictorial-data.ts`, `scenario-data.ts`, `sensitivity-data.ts`, `accessibility.ts`, `export.ts` — pure browser-safe dataset builders for all 9 chart types across 6 analysis sections, `AccessibleChartSummary` tabular fallbacks, and CSV/SVG export utilities. See [VISUALIZATION_SPECIFICATION.md](VISUALIZATION_SPECIFICATION.md).
