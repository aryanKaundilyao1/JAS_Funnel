# Owner Decisions Log — JAS Funnel

## 1. Purpose

Track all architectural, product, branding, and infrastructure decisions with explicit governance states: `CONFIRMED`, `PROPOSED — PENDING OWNER APPROVAL`, `UNVERIFIED`, or `DEFERRED`.

Related: [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) | [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)

## 2. Decision Registry

| ID      | Decision                                                                                                      | Status                              | Notes                                                             |
| :------ | :------------------------------------------------------------------------------------------------------------ | :---------------------------------- | :---------------------------------------------------------------- |
| `OD-01` | Product identity: **JAS Funnel** (`JAS-TOOL-001`), tagline _"Know your gap. Plan your growth."_               | `CONFIRMED`                         | Free public utility; no login required.                           |
| `OD-02` | Browser-side pure TS calculation engine; no AI/Python/Redis                                                   | `CONFIRMED`                         | Exact inputs remain local by default.                             |
| `OD-03` | Universal requirement intake (`JF-REQ-001`) is highest commercial priority                                    | `CONFIRMED`                         | 12 categories; `PENDING_VERIFICATION` initial status.             |
| `OD-04` | Canonical tool route `/funnel` (with `/sales-funnel-calculator` redirect/alias)                               | `PROPOSED — PENDING OWNER APPROVAL` | Supports both canonical and descriptive slug.                     |
| `OD-05` | Repository name `jas-funnel` & subdomain `tools.jasconnect.co.in`                                             | `PROPOSED — PENDING OWNER APPROVAL` | Independent deployment from main JAS app.                         |
| `OD-06` | Stack: Next.js App Router + Tailwind + Zod + Drizzle/Prisma + PostgreSQL + Vitest                             | `PROPOSED — PENDING OWNER APPROVAL` | Matches TypeScript + PLpgSQL profile.                             |
| `OD-07` | JAS brand hex codes (Surf the Web blue, Ethereal Green), fonts, and SVG logos                                 | `UNVERIFIED`                        | Pending asset extraction from `jasconnect.co.in` or owner upload. |
| `OD-08` | Main JAS repository schemas (`organizations`, `contacts`, `opportunities`, `evidence`) & community onboarding | `UNVERIFIED`                        | Main repo not accessible in current workspace.                    |
| `OD-09` | Approved GCP hosting, Cloud SQL PostgreSQL instance, and DNS configuration                                    | `UNVERIFIED`                        | No `gcloud` or `psql` config present locally.                     |
| `OD-10` | Data retention/deletion policy & legal copy for `/privacy` and `/terms`                                       | `UNVERIFIED`                        | Pending owner/legal review.                                       |
| `OD-11` | Extended 9-stage funnel, CAC/margin modeling, admin dashboards, JAS sync adapter                              | `DEFERRED`                          | Excluded from Day-One MVP.                                        |
