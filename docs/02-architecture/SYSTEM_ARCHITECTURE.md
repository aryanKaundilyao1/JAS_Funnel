# System Architecture — JAS Funnel

## 1. Purpose

Define the high-level system architecture, deployment isolation, and runtime boundaries for **JAS Funnel** (`JAS-TOOL-001`) within the **JAS Tools** ecosystem.

Related: [TECH_STACK.md](TECH_STACK.md) | [JAS_INTEGRATION.md](../04-data/JAS_INTEGRATION.md) | [DEPLOYMENT_PLAN.md](../06-launch/DEPLOYMENT_PLAN.md)

## 2. Architectural Principles

- **Independently Deployable:** `tools.jasconnect.co.in` runs as an independent Next.js application separate from the main `jasconnect.co.in` production codebase.
- **Browser-Side Calculation:** All funnel math (`JF-CALC-001`) executes in pure TypeScript in the browser. No backend API is called during calculation or scenario simulation.
- **Monolithic Simplicity:** Next.js App Router + Route Handlers + PostgreSQL. No microservices, Redis, message queues, Python services, or external AI APIs.
- **Strict Data Isolation:** Private calculator inputs stay local; only explicit, user-authorized submissions reach PostgreSQL.

## 3. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Browser["Visitor Browser"]
        UI["Next.js / React UI (Stitch Design)"]
        Calc["Pure TS Calculation Engine"]
        LS["Optional localStorage (Device-Only)"]
        UI <--> Calc
        UI <--> LS
    end

    subgraph App["JAS Tools Server (GCP - Proposed)"]
        RH["Next.js Route Handlers (/api/*)"]
        Val["Zod Validation + Rate Limit + Abuse Controls"]
        RH --> Val
    end

    subgraph Data["PostgreSQL Database (Proposed)"]
        ReqDB["contacts / requirements / consents / network_interests"]
        AnaDB["tool_events / research_contributions"]
    end

    subgraph JAS["Main JAS Connect Platform (Unverified / Isolated)"]
        Web["www.jasconnect.co.in & /community"]
        FutureInt["Future Verified Requirement Sync Adapter"]
    end

    UI -- "POST /api/requirements, /network/interests" --> RH
    UI -- "POST /api/events, /research (No PII/Inputs)" --> RH
    Val -- "Transactional Write" --> ReqDB
    Val -- "Sanitized Write" --> AnaDB
    UI -. "External Links" .-> Web
    ReqDB -. "Deferred Post-Verification Adapter" .-> FutureInt
```

## 4. Runtime Boundaries

1. **Client Bundle:** Contains UI, pure calculation engine, and Zod client-side form schemas. Contains **zero** database credentials, admin keys, or privileged tokens.
2. **Server Route Handlers:** Execute Zod validation, honeypot/rate-limit checks, duplicate detection, and transactional PostgreSQL writes. Currently initialized: `GET /api/health` (returns `database: "unconfigured"` when `DATABASE_URL` is unset; live DB connectivity is `UNVERIFIED`).
3. **Database Access:** Restricted to server-side connection strings managed via environment/secret management (`src/lib/env.ts` + `src/lib/database/client.ts`); no public read endpoints for `business_requirements` or `business_contacts`.
4. **Integration Isolation:** `src/lib/integrations/jas-adapter.ts` defines the isolated boundary stub for future verified JAS Connect synchronization without touching the main JAS Connect repository.
