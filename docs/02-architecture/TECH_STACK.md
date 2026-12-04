# Technology Stack — JAS Funnel

## 1. Purpose

Document the proposed technology stack, alignment with reported JAS Connect language distribution, and verification status of local/cloud dependencies.

Related: [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) | [OWNER_DECISIONS.md](../07-governance/OWNER_DECISIONS.md)

## 2. Main JAS Repository Context (User-Provided / Unverified)

The user-provided language distribution for the main JAS repository is:

- TypeScript (89.9%), PLpgSQL (4.1%), JavaScript (2.8%), Shell (1.4%), HTML (1.1%), CSS (0.6%), Other (0.1%).
- **Verification Status:** `UNVERIFIED` — the main JAS repository is not accessible in this workspace, so exact framework versions, ORM choice, and cloud infrastructure details remain unverified.

## 3. Initialized & Proposed Stack for JAS Funnel

| Layer                         | Technology & Installed Version                                                   | Rationale                                                            | Status                                     |
| :---------------------------- | :------------------------------------------------------------------------------- | :------------------------------------------------------------------- | :----------------------------------------- |
| **Runtime / Package Manager** | Node `v24.13.1` + `pnpm` 12.23.0                                                 | Fast deterministic dependency resolution and server runtime          | `INITIALIZED`                              |
| **Framework**                 | Next.js 15.5.29 (App Router) + React 19.3.1                                      | Full-stack TypeScript, SSR/SSG for SEO, API Route Handlers           | `INITIALIZED — PENDING OWNER UI APPROVAL`  |
| **Language**                  | TypeScript 5.9.3 (strict)                                                        | Type safety across calculation engine, Zod, and API contracts        | `CONFIRMED`                                |
| **Styling**                   | Tailwind CSS 4.3.5 + JAS Design Tokens                                           | Rapid alignment with Stitch designs; brand tokens pending extraction | `INITIALIZED — BRAND TOKENS UNVERIFIED`    |
| **Icons & Charts**            | `lucide-react` + `recharts`                                                      | Clean funnel & comparison charts without heavy bundle bloat          | `INITIALIZED (PACKAGES INSTALLED)`         |
| **Validation**                | `zod` 3.25.76                                                                    | Shared client/server schema validation                               | `CONFIRMED`                                |
| **Database**                  | PostgreSQL                                                                       | Relational durability, transactions, alignment with PLpgSQL          | `CONFIRMED — LIVE CONNECTIVITY UNVERIFIED` |
| **DB Adapter / ORM**          | Drizzle ORM 0.44.7 + `pg` 8.23.1 (`database/migrations/0001_initial_schema.sql`) | Type-safe queries + SQL migration-based schema management            | `INITIALIZED — LIVE DB UNVERIFIED`         |
| **Testing**                   | Vitest 3.2.7                                                                     | Fast unit and API handler testing                                    | `INITIALIZED`                              |
| **Hosting**                   | Google Cloud (e.g., Cloud Run) + Cloud SQL                                       | Aligns with approved JAS GCP infrastructure                          | `UNVERIFIED`                               |

## 4. Explicitly Excluded Technologies

- **Excluded:** Python, Redis, microservices, message queues, external AI/LLM APIs, paid third-party data enrichment APIs, and public auth/login providers.
