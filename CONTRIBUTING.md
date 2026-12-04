# Contributing to JAS Funnel

## 1. Purpose

This guide defines the branching, commit, code quality, and review standards for **JAS Funnel** (`JAS-TOOL-001`) and future **JAS Tools** utilities.

## 2. Branching & Git Workflow

- `main` holds only owner-reviewed and approved milestones.
- Work in focused feature or documentation branches (e.g., `docs/phase-1-foundation`, `feat/calc-engine`, `feat/stitch-ui`).
- Keep commits atomic and descriptive using conventional prefixes (`docs:`, `feat:`, `fix:`, `test:`, `chore:`).
- Never commit `.env`, `.env.local`, service-account keys, or any secrets.
- Never push directly to production or merge without owner/reviewer sign-off.

## 3. Code Quality Standards (Implementation Phases)

- **TypeScript Strictness:** No `any` in domain logic, API contracts, or calculation functions.
- **Pure Calculation Logic:** Keep all funnel math in pure, deterministic TypeScript modules with zero React/DOM or network dependencies.
- **Validation:** Validate all API payloads server-side with Zod; return structured, non-leaky error responses.
- **Accessibility & Responsiveness:** All interactive controls must support keyboard navigation, visible focus states, and mobile viewports.
- **Documentation Integrity:** Update [DEVELOPMENT_STATUS.md](docs/07-governance/DEVELOPMENT_STATUS.md) and [OWNER_DECISIONS.md](docs/07-governance/OWNER_DECISIONS.md) when decisions or milestones change.

## 4. Verification Before Review

Before requesting review on any implementation PR:

1. Run lint (`npm run lint`).
2. Run TypeScript check (`npx tsc --noEmit`).
3. Run automated tests (`npm test`), including the Section 16 reference calculation test case.
4. Run production build (`npm run build`).
5. Inspect `git diff` to confirm no unintended files or secrets are included.
