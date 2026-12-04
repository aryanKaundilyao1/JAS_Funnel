# Technology Stack — JAS Funnel

## 1. Purpose

Document the proposed technology stack, alignment with reported JAS Connect language distribution, and verification status of local/cloud dependencies.

Related: [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) | [OWNER_DECISIONS.md](../07-governance/OWNER_DECISIONS.md)

## 2. Main JAS Repository Context (User-Provided / Unverified)

The user-provided language distribution for the main JAS repository is:
* TypeScript (89.9%), PLpgSQL (4.1%), JavaScript (2.8%), Shell (1.4%), HTML (1.1%), CSS (0.6%), Other (0.1%).
* **Verification Status:** `UNVERIFIED` — the main JAS repository is not accessible in this workspace, so exact framework versions, ORM choice, and cloud infrastructure details remain unverified.

## 3. Proposed Stack for JAS Funnel

| Layer | Proposed Technology | Rationale | Status |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + React | Full-stack TypeScript, SSR/SSG for SEO, API Route Handlers | `PROPOSED — PENDING OWNER APPROVAL` |
| **Language** | TypeScript (strict) | Type safety across calculation engine, Zod, and API contracts | `CONFIRMED` |
| **Styling** | Tailwind CSS + JAS Design Tokens | Rapid alignment with Stitch designs; tokens pending extraction | `PROPOSED — PENDING OWNER APPROVAL` |
| **Icons & Charts** | `lucide-react` + `recharts` (or CSS/SVG fallback) | Clean funnel & comparison charts without heavy bundle bloat | `PROPOSED — PENDING OWNER APPROVAL` |
| **Validation** | `zod` | Shared client/server schema validation | `CONFIRMED` |
| **Database** | PostgreSQL | Relational durability, transactions, alignment with PLpgSQL | `CONFIRMED` |
| **DB Adapter / ORM** | Drizzle ORM or Prisma (with SQL migrations) | Type-safe queries + migration-based schema management | `PROPOSED — PENDING OWNER APPROVAL` |
| **Testing** | Vitest + React Testing Library | Fast unit/API/component testing | `PROPOSED — PENDING OWNER APPROVAL` |
| **Hosting** | Google Cloud (e.g., Cloud Run) + Cloud SQL | Aligns with approved JAS GCP infrastructure | `UNVERIFIED` |

## 4. Explicitly Excluded Technologies

* **Excluded:** Python, Redis, microservices, message queues, external AI/LLM APIs, paid third-party data enrichment APIs, and public auth/login providers.
