# Feature Specification — JAS Funnel

## 1. Purpose

Provide detailed functional specifications for every feature ID defined in [PRD.md](PRD.md), establishing exact behavior for engineering and testing.

Related: [CALCULATION_ENGINE.md](../02-architecture/CALCULATION_ENGINE.md) | [REQUIREMENT_GENERATION.md](../04-data/REQUIREMENT_GENERATION.md) | [TEST_PLAN.md](../05-engineering/TEST_PLAN.md)

---

## 2. Calculator Features (`JF-CALC-*`)

> **Phase 3C Status:** Pure TypeScript engine logic for `JF-CALC-001` through `JF-CALC-004` (`src/lib/calculator/`) and owner-authorized visualization data/hook layers (`src/lib/visualization/`, `src/hooks/use-visualization.ts`, `src/types/visualization.ts`) are implemented and unit-verified. Public UI pages and chart rendering components (`JF-CALC-005`, `JF-CALC-006`) remain **NOT IMPLEMENTED — AWAITING STITCH**.

### `JF-CALC-001`: Core Reverse-Funnel Calculation

- **Inputs:** Currency (denomination only, no FX conversion), Reporting Period (Monthly / Quarterly / Annual — kept consistent without silent conversion), Revenue Measurement Definition, Target Revenue, Current Expected Revenue, Average Deal Value, Current Funnel Counts (Prospects, Booked Meetings, Attended Meetings, Qualified Opportunities, Won Deals), and Conversion Rates (Contact-to-Booking %, Attendance %, Qualification %, Opportunity Win %).
- **Modes:**
  - **Total Target Mode:** Computes required funnel based on `Target Revenue`.
  - **Incremental Gap Mode:** Computes `Revenue Gap = max(0, Target Revenue - Current Expected Revenue)` and derives additional deals, opportunities, meetings, and prospects needed to close the gap.
- **Formulas:** Rounding up (`Math.ceil`) at each funnel stage; `Nominal Qualified Pipeline Value = Required Qualified Opportunities × Average Deal Value`.
- **Disclaimer:** All outputs are labeled as **planning estimates**, noting that pipeline generated today may close outside the selected reporting period.

### `JF-CALC-002`: Edge-Case & Validation Handling

- Zero revenue target → `0` required deals/activity, no `Infinity`/`NaN`, and no misleading attainment percentage.
- Zero average deal value or zero/missing required conversion rate → clear **Unavailable / Impossible Result** state explaining which rate or value prevents calculation.
- Negative inputs rejected; extreme values bounded; fractional financial inputs supported cleanly.
- Current-vs-required comparison is only shown when reporting periods and definitions are compatible; never subtract existing activity twice.

### `JF-CALC-003`: Interactive Sliders & Scenario Simulator

- Live recalculation on any input or slider change.
- Side-by-side comparison between **Original Assumptions** and **Simulated Scenario** (e.g., improved conversion rates, increased outreach capacity, or changed average deal value), plus one-click Reset.

### `JF-CALC-004`: Deterministic Diagnostics & Action Plan

- Rule-based bottleneck detection for: insufficient prospect volume, insufficient meetings, low attendance, weak qualification, weak closing performance, long sales cycles, capacity constraints, and low average deal value.
- **No fabricated benchmarks:** Only label a stage as underperforming when supported by a valid user target, historical baseline, or explicitly labeled comparison.

### `JF-CALC-005`: Report Export

- Copy formatted sales plan to clipboard.
- Print / Browser Save as PDF (`@media print` clean layout) including assumptions, calculation limitations, and discreet JAS Funnel attribution.

### `JF-CALC-006`: Device-Only Persistence

- Optional `localStorage` persistence for calculator inputs with explicit "Clear stored data" and "Reset calculator" controls.

---

## 3. Requirement Generation Features (`JF-REQ-*`)

> **Phase 2 Status:** Privacy-safe diagnostic summary (`generateSafeDiagnosticSummary`) and category suggestions (`suggestRequirementCategories`) are implemented in `src/lib/requirements/`. `POST /api/requirements` persistence, `<RequirementIntakeForm />`, and `/thank-you` remain pending.

### `JF-REQ-001`: Universal Business Requirement Intake

- Reusable `<RequirementIntakeForm />` embeddable across all future JAS Tools and standalone at `/requirements`.
- **12 Categories:** Customer acquisition, Lead generation, Qualified meeting generation, Marketing services, CRM and sales software, Software development, Recruitment, Suppliers and procurement, Business partnerships, Business consulting, Funding connections, Other commercial requirements.
- **Required Fields:** Full name, valid email, company name, requirement category, requirement description, explicit requirement-specific contact authorization.
- **Auto-populated Metadata:** `sourceToolId` (`JAS-TOOL-001`), `toolVersion`, timestamp, permitted campaign attribution, partner referral (if any), unique submission reference, initial status `PENDING_VERIFICATION`.

### `JF-REQ-002`: Diagnostic Attachment Control

- Never auto-attach exact calculator inputs.
- Provide an explicit preview of the summarized diagnostic payload and a separate, unchecked opt-in checkbox to include it.

### `JF-REQ-003`: Genuine Confirmation

- Redirect or transition to `/thank-you` **only** after `POST /api/requirements` returns HTTP `201` with a persisted submission reference.

---

## 4. Network & Ecosystem Features (`JF-NET-*`)

### `JF-NET-001`: JAS Community Links

- Direct links to `https://www.jasconnect.co.in/community` without duplicating community membership registration or claiming automatic membership.

### `JF-NET-002`: Contributor & Service-Provider Interest

- Separate interest forms on `/network` (and optional opt-ins on `/requirements`) capturing contributor expertise/coverage and service-provider capabilities/target markets. Initial release registers legitimate interest only—no rewards, marketplace, or guaranteed introductions.

---

## 5. Data, Security & UI Features (`JF-DATA-*`, `JF-SEC-*`, `JF-UI-*`)

- `JF-DATA-001`: 6-layer data separation; separate non-preselected consent records storing purpose, notice version, and timestamp.
- `JF-DATA-002`: Privacy-safe event tracking (strict allowlist; zero PII or private financial numbers).
- `JF-UI-001` / `JF-UI-002`: Shared navigation, footer, tool registry, homepage directory, and Stitch-aligned pages.
- `JF-SEC-001`: Server-side Zod validation, rate limiting, duplicate submission cooldown, honeypot field, and restricted DB/admin access.
