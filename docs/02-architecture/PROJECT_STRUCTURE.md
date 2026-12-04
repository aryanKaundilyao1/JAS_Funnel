# Project Structure — JAS Funnel

## 1. Purpose

Define the proposed Next.js App Router directory layout so future tools (`JAS-TOOL-002`, etc.) can reuse shared layout, requirement intake, consent, and database infrastructure cleanly.

Related: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) | [COMPONENT_SPECIFICATION.md](../03-design/COMPONENT_SPECIFICATION.md)

## 2. Repository Layout (Phase 1 Foundation Initialized + Planned App Routes)

```text
jas-funnel/
├── database/
│   └── migrations/
│       └── 0001_initial_schema.sql  # Initialized 8-table PostgreSQL DDL (UNVERIFIED against live DB)
├── docs/                            # Complete project documentation (Phase 1)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts      # Initialized: GET /api/health (returns unconfigured if no DB)
│   │   │   ├── tools/route.ts       # Planned (Phase 4)
│   │   │   ├── requirements/route.ts # Planned (Phase 4)
│   │   │   ├── network/interests/route.ts # Planned (Phase 4)
│   │   │   ├── research/route.ts    # Planned (Phase 4/5)
│   │   │   └── events/route.ts      # Planned (Phase 5)
│   │   ├── funnel/                  # Planned (Phase 3, Stitch-approved)
│   │   ├── sales-funnel-calculator/ # Planned redirect/alias to /funnel
│   │   ├── requirements/            # Planned (Phase 3/4)
│   │   ├── network/                 # Planned (Phase 3/4)
│   │   ├── about/                   # Planned (Phase 5)
│   │   ├── privacy/                 # Planned (Phase 5)
│   │   ├── terms/                   # Planned (Phase 5)
│   │   ├── thank-you/               # Planned (Phase 3/4)
│   │   ├── layout.tsx               # Initialized root layout
│   │   ├── page.tsx                 # Initialized placeholder root page (pending Stitch)
│   │   └── globals.css              # Initialized Tailwind v4 base styles
│   ├── config/
│   │   └── tools.ts                 # Initialized: TOOLS_REGISTRY (JAS-TOOL-001 as INTERNAL_DEV)
│   ├── lib/
│   │   ├── api/response.ts          # Initialized: okResponse, errorResponse, validationErrorResponse
│   │   ├── database/
│   │   │   ├── client.ts            # Initialized: Drizzle + pg singleton & checkDatabaseConnection
│   │   │   └── schema.ts            # Initialized: Drizzle schema for 8 entities
│   │   ├── integrations/
│   │   │   └── jas-adapter.ts       # Initialized: isolated integration boundary stub
│   │   ├── security/index.ts        # Initialized: rate-limit constants, redaction, payload limits
│   │   ├── tools/registry.ts        # Initialized: getAllTools, getToolById, getToolBySlug, getPublicTools
│   │   ├── validation/              # Initialized: analytics, calculator, network, requirements, research
│   │   ├── env.ts                   # Initialized: publicEnv & getServerEnv()
│   │   └── calculator/              # Planned (Phase 3): pure TS calculation engine
│   ├── types/                       # Initialized: analytics, api, calculator, network, requirements, tools
│   └── tests/
│       └── unit/                    # Initialized: Vitest unit tests (registry, validation, env/security, health)
├── .env.example
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```
