# API Contracts — JAS Funnel

## 1. Purpose

Define all MVP and future protected API endpoints, Zod validation rules, rate limits, duplicate handling, and fictional example payloads.

Related: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | [SECURITY_REQUIREMENTS.md](../05-engineering/SECURITY_REQUIREMENTS.md)

> **Important:** The calculator itself (`JF-CALC-001`) executes purely in the browser and **never** calls a backend API for calculations.
>
> **Phase 3A Status:** All 6 API routes (`/api/health`, `/api/tools`, `/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`) are **Implemented & Unit-Verified** (with mocked DB). **Live PostgreSQL persistence is Implemented & Unverified.** For complete frontend payload/header/error contracts, see [FRONTEND_INTEGRATION_CONTRACT.md](../03-design/FRONTEND_INTEGRATION_CONTRACT.md).

---

## 2. MVP Endpoints

### 2.1 `GET /api/health`

- **Purpose:** Service & database readiness probe.
- **Response (`200 OK` when DB is available, `503 Service Unavailable` when unavailable):**

```json
{
  "status": "ok",
  "service": "jas-funnel",
  "database": "available",
  "timestamp": "2026-12-04T15:00:00.000Z"
}
```

- **Failure (`503 Service Unavailable`):** Returned when DB connection fails (without leaking connection strings).

### 2.2 `POST /api/requirements` (Highest Priority — `JF-REQ-001`)

- **Purpose:** Validate and persist a first-party business requirement with explicit consent records.
- **Auth:** Public (protected by Zod, honeypot, rate limiting: e.g., 5 req / 15 min per IP, and duplicate-submission hash cooldown).
- **Request Payload (Fictional Example):**

```json
{
  "fullName": "Asha Mehta",
  "email": "asha@acme-example.com",
  "companyName": "Acme Logistics Pvt Ltd",
  "requirementCategory": "Qualified meeting generation",
  "requirementDescription": "Need 20 qualified enterprise supply-chain meetings per quarter in APAC.",
  "sourceToolId": "JAS-TOOL-001",
  "toolVersion": "1.0.0",
  "honeypot": "",
  "consents": {
    "requirementContact": true,
    "diagnosticAttachment": false,
    "communityInterest": false,
    "contributorInterest": false,
    "providerInterest": false,
    "marketingOptIn": false,
    "noticeVersion": "2026-12-v1"
  }
}
```

- **Success Response (`201 Created`):**

```json
{
  "referenceCode": "REQ-2026-8F4A2C",
  "status": "PENDING_VERIFICATION",
  "submittedAt": "2026-12-04T15:05:00.000Z"
}
```

- **Error Responses:**
  - `400 Bad Request`: Zod validation failure (field-level errors; `requirementContact` must be `true`).
  - `409 Conflict`: Duplicate submission detected within cooldown window.
  - `429 Too Many Requests`: Rate limit exceeded.
  - `500 Internal Server Error`: Persistence failed (no fake confirmation).

### 2.3 `POST /api/network/interests` (`JF-NET-002`)

- **Purpose:** Register Contributor Network or Service-Provider Network interest.
- **Request Payload (Fictional Example):**

```json
{
  "interestType": "CONTRIBUTOR",
  "fullName": "Rohan Verma",
  "email": "rohan@advisory-example.com",
  "companyName": "Verma GTM Advisory",
  "designation": "Fractional CRO",
  "expertiseIndustries": ["SaaS", "FinTech"],
  "geographicCoverage": ["India", "SEA"],
  "opportunityCategories": ["Customer acquisition", "Business partnerships"],
  "guidelinesAccepted": true,
  "noticeVersion": "2026-12-v1",
  "honeypot": ""
}
```

- **Success Response (`201 Created`):** `{ "referenceCode": "NET-2026-3D9B1E", "status": "REGISTERED" }`

### 2.4 `GET /api/tools` (MVP Stretch)

- **Purpose:** Return public tool registry metadata (`JAS-TOOL-001` and `COMING_SOON` entries).

### 2.5 `POST /api/research` (MVP Stretch — `JF-DATA-003`)

- **Purpose:** Store optional, non-identifying banded metrics (`industry`, `companySizeBand`, `dealValueBand`, etc.). Rejects any request containing email, name, or exact financial figures.

### 2.6 `POST /api/events` (MVP Stretch — `JF-DATA-002`)

- **Purpose:** Record allowlisted privacy-safe events (`tool_viewed`, `calculator_completed`, etc.). Strips/rejects any PII or private calculator inputs.

---

## 3. Future Protected Admin Endpoints (`DEFERRED`)

- `GET /api/admin/requirements` — List requirements for verification (requires approved admin auth).
- `PATCH /api/admin/requirements/:id` — Transition status & record `requirement_reviews`.
- `GET /api/admin/analytics` — Aggregated funnel & requirement KPIs.
