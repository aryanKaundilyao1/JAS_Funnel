# Project Structure — JAS Funnel

## 1. Purpose

Define the proposed Next.js App Router directory layout so future tools (`JAS-TOOL-002`, etc.) can reuse shared layout, requirement intake, consent, and database infrastructure cleanly.

Related: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) | [COMPONENT_SPECIFICATION.md](../03-design/COMPONENT_SPECIFICATION.md)

## 2. Proposed Repository Layout (`PROPOSED — PENDING OWNER APPROVAL`)

```text
jas-funnel/
├── docs/                           # Complete project documentation (Phase 1)
├── prisma/ or drizzle/             # Migration-based PostgreSQL schema & migrations
├── public/                         # Verified JAS logos, favicons, OG assets
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx            # / — JAS Tools Homepage & Directory
│   │   │   ├── funnel/
│   │   │   │   └── page.tsx        # /funnel — Canonical JAS Funnel Calculator
│   │   │   ├── sales-funnel-calculator/
│   │   │   │   └── page.tsx        # Redirect (301/308) or alias to /funnel
│   │   │   ├── requirements/
│   │   │   │   └── page.tsx        # /requirements — Universal Requirement Intake
│   │   │   ├── network/
│   │   │   │   └── page.tsx        # /network — Community, Contributor & Provider Interest
│   │   │   ├── about/
│   │   │   │   └── page.tsx        # /about — About JAS Tools & JAS Connect
│   │   │   ├── privacy/
│   │   │   │   └── page.tsx        # /privacy — Privacy & Consent Notice
│   │   │   ├── terms/
│   │   │   │   └── page.tsx        # /terms — Terms of Use & Limitations
│   │   │   └── thank-you/
│   │   │       └── page.tsx        # /thank-you — Genuine Submission Confirmation
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   ├── tools/route.ts
│   │   │   ├── requirements/route.ts
│   │   │   ├── network/interests/route.ts
│   │   │   ├── research/route.ts
│   │   │   └── events/route.ts
│   │   ├── layout.tsx              # Shared root layout, fonts, metadata
│   │   └── globals.css             # Brand tokens & print styles
│   ├── components/
│   │   ├── layout/                 # Navbar, Footer, PageShell
│   │   ├── tools/                  # ToolCard, ToolDirectory
│   │   ├── calculator/             # CalculatorWorkspace, Sliders, Charts, ReportExport
│   │   ├── requirements/           # Reusable <RequirementIntakeForm />
│   │   ├── network/                # ContributorForm, ServiceProviderForm
│   │   └── ui/                     # Accessible form primitives
│   ├── config/
│   │   ├── tools-registry.ts       # Metadata for JAS-TOOL-001 & upcoming tools
│   │   └── constants.ts            # Categories, currencies, notice versions
│   ├── lib/
│   │   ├── calculator/             # Pure TS calculation engine, diagnostics, types
│   │   ├── validation/             # Shared Zod schemas
│   │   ├── db/                     # PostgreSQL client & transactional helpers
│   │   ├── security/               # Rate limiting, duplicate hash, sanitization
│   │   └── analytics/              # Privacy-safe event emitter
│   └── tests/                      # Unit, API contract, and integration tests
├── .env.example
├── package.json
└── tsconfig.json
```
