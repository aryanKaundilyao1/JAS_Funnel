# AGENTS.md — Engineering & Agent Operating Rules

## 1. Purpose

This document defines the mandatory operating rules, authority boundaries, and coordination protocols for all AI and human engineering agents working on **JAS Funnel** (`JAS-TOOL-001`) and the **JAS Tools** repository.

Related: [AGENT_RESPONSIBILITIES.md](docs/05-engineering/AGENT_RESPONSIBILITIES.md) | [OWNER_DECISIONS.md](docs/07-governance/OWNER_DECISIONS.md)

## 2. Authority & Governance

- The **Product Owner** has final authority over product scope, features, visual design (via Google Stitch), technology decisions, data collection, commercial workflows, integrations, and production releases.
- Agents MUST NOT autonomously merge to `main`, push to remote without approval, or deploy to production.
- Agents MUST NOT invent credentials, database schemas, brand hex values, existing integrations, or test/deployment results.
- All unapproved decisions must be marked `PROPOSED — PENDING OWNER APPROVAL` or `UNVERIFIED`.

## 3. Non-Negotiable Technical & Privacy Rules

1. **No Frontend Redesign:** Do not implement or redesign public UI screens without owner-approved Google Stitch designs.
2. **Browser-Side Calculator:** Exact calculator financial inputs and funnel counts remain in the browser by default. Never transmit them to analytics, URLs, logs, or error reporting.
3. **No Fake Leads:** Anonymous calculator usage must never automatically generate an identifiable sales lead.
4. **Universal Requirement Intake:** Requirement generation (`POST /api/requirements`) is the highest commercial priority. Never force community/network/marketing opt-in to submit a requirement, and never preselect optional permissions.
5. **Genuine Confirmation Only:** Never display `/thank-you` or a submission confirmation unless server-side persistence succeeded and returned a real reference ID.
6. **No Scope Creep:** Do not introduce Python, Redis, microservices, AI APIs, paid external APIs, or public user accounts/login without explicit owner approval.
7. **Main App Isolation:** Do not modify the main JAS Connect production repository, database, or authentication system without an approved integration plan.

## 4. Multi-Agent Ownership Model

When parallel agents are authorized by the owner:

| Agent        | Role                 | Primary Ownership                                                                              |
| :----------- | :------------------- | :--------------------------------------------------------------------------------------------- |
| **Agent 01** | Frontend             | Owner-approved Stitch UI implementation, shared layout, charts, responsive/a11y polish         |
| **Agent 02** | Backend & Data       | Pure TS calculation engine, Zod schemas, PostgreSQL migrations, API routes, requirement intake |
| **Agent 03** | Review & Integration | Unit/integration/E2E tests, privacy & security audit, code review, GCP deployment readiness    |

## 5. Reporting Requirements

At the end of every phase, agents must report:

- Completed functionality and files changed.
- Exact tests/checks executed and observed results (never claim tests passed if not run).
- Remaining dependencies, blockers, and assumptions.
- Git branch and commit status.
- Next recommended action.
