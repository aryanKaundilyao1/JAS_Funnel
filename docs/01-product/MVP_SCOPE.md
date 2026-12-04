# MVP Scope & Prioritization — JAS Funnel

## 1. Purpose

Clearly separate **Day-One MVP Scope** (designed for the core 60-minute implementation sprint once Stitch designs and infrastructure are ready) from **Extended** and **Deferred** functionality.

Related: [PRD.md](PRD.md) | [IMPLEMENTATION_PLAN.md](../05-engineering/IMPLEMENTATION_PLAN.md)

## 2. Day-One MVP Scope (`CONFIRMED` Core)

If time or scope becomes constrained, **never** cut requirement generation, calculation accuracy, permission recording, or safe UI.

### Included in MVP

1. **Core Calculator (`/funnel` + `/sales-funnel-calculator` alias/redirect):**
   - Simplified 5-stage funnel (Prospects → Booked Meetings → Attended Meetings → Qualified Opportunities → Won Deals).
   - Total Target & Incremental Gap calculation modes.
   - Edge-case handling (zero target, zero deal value, zero/missing rates).
   - Interactive conversion sliders & basic scenario comparison.
   - Deterministic recommendations & action plan.
   - Copy results & Browser Print / Save as PDF.
   - Optional browser-only (`localStorage`) persistence + Reset.
2. **Universal Requirement Intake (`/requirements` + embedded CTA):**
   - All 12 requirement categories, required + optional fields, explicit contact authorization.
   - Optional previewed diagnostic attachment (separate opt-in).
   - Server-side Zod validation, rate limiting, duplicate protection, transactional PostgreSQL persistence in `PENDING_VERIFICATION` status.
   - Genuine `/thank-you` confirmation with unique reference ID.
3. **Network & Supporting Routes:**
   - `/` (Homepage tool directory with JAS Funnel live & future tools marked Coming Soon).
   - `/network` (JAS Community link + Contributor & Service-Provider interest registration).
   - `/about`, `/privacy` (noting pending legal/policy review if applicable), `/terms`.
4. **Infrastructure & Privacy:**
   - `GET /api/health`, `POST /api/requirements`, `POST /api/network/interests`.
   - Separate consent records with purpose, notice version, timestamp.

## 3. MVP Stretch (Include if Sprint Time Permits)

- `GET /api/tools` (dynamic tool registry endpoint; can be static config in MVP if needed).
- `POST /api/research` (optional banded research contribution).
- `POST /api/events` (privacy-aware analytics ingestion).
- Responsive Recharts funnel visualization (fallback: clean accessible bar/funnel visual if charting adds friction).

## 4. Explicitly Deferred (Post-MVP)

- `JF-CALC-007`: Full 9-stage funnel (Replies, Positive Replies, Proposals Sent), acquisition spending/CAC, and gross margin modeling.
- Dark mode toggle and custom white-label PDF branding.
- Admin dashboards (`/admin/requirements`, `/admin/analytics`, `/admin/network`, `/admin/contributors`).
- Automated CRM sync / JAS opportunity-engine push adapter.
- Contributor rewards, reputation scoring, marketplace matching, or automated opportunity distribution.
- Public user accounts, login/SSO, or multi-user workspaces.
- Industry benchmark database (never fabricate benchmarks).
