# Agent Responsibilities — JAS Funnel

## 1. Purpose

Define clear file ownership, handoff contracts, and merge rules for parallel engineering execution after Phase 1.

Related: [AGENTS.md](../../AGENTS.md) | [TASK_BACKLOG.md](TASK_BACKLOG.md)

## 2. Role Boundaries

- **Agent 01 — Frontend (`src/app/(public)/**`, `src/components/**`, `src/styles/**`):**
  - Implements owner-approved Stitch designs only.
  - Consumes `src/lib/calculator/` and `src/lib/validation/` without duplicating math or schemas.
- **Agent 02 — Backend & Data (`src/lib/calculator/**`, `src/lib/db/**`, `src/lib/validation/**`, `src/app/api/**`, `prisma/` or `drizzle/`):**
  - Owns pure calculation engine, Zod contracts, DB migrations, route handlers, and abuse controls.
- **Agent 03 — Review, Testing & Integration (`src/tests/**`, `docs/06-launch/**`):**
  - Owns unit/integration/privacy tests, security & a11y review, production build verification, and GCP deployment readiness.

## 3. Handoff & Merge Rules

- Agents work in isolated branches/worktrees when parallelized.
- API contracts in [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md) are the shared interface between Agent 01 and Agent 02.
- **No autonomous merging or production deployment** without Product Owner approval.
