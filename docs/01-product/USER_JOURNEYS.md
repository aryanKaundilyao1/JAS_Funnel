# User Journeys — JAS Funnel

## 1. Purpose

Map the primary visitor and commercial journeys across **JAS Funnel** (`JAS-TOOL-001`) and **JAS Tools** to guide Stitch UI design (`STITCH_PROMPTS.md`) and E2E acceptance testing (`TEST_PLAN.md`).

Related: [PAGE_STRUCTURE.md](../03-design/PAGE_STRUCTURE.md) | [REQUIREMENT_GENERATION.md](../04-data/REQUIREMENT_GENERATION.md)

## 2. Journey 1: Anonymous Calculator & Scenario Planning

1. Visitor lands on `/` or directly on `/funnel` (via SEO, LinkedIn, or JAS Connect).
2. Reviews tool purpose; selects Currency, Reporting Period, Target Revenue, Current Expected Revenue, Average Deal Value, and conversion rates.
3. Views live **Total Target** and **Incremental Gap** outputs, nominal pipeline value, and deterministic bottleneck diagnostics.
4. Adjusts conversion sliders to test a **Scenario** (e.g., improving win rate from 20% to 25%) and compares side-by-side results.
5. Copies sales plan or prints / saves as PDF.
6. **Privacy Guarantee:** Zero personal data collected; zero network calls containing private calculator inputs.

## 3. Journey 2: Calculator-to-Requirement Submission (`JF-REQ-001`, `JF-REQ-002`)

```mermaid
sequenceDiagram
    participant U as Visitor
    participant C as Calculator UI
    participant R as Requirement Form
    participant API as POST /api/requirements
    participant DB as PostgreSQL

    U->>C: Completes funnel calculation
    U->>R: Clicks "Get Help Closing Your Gap"
    R-->>U: Shows empty form (no auto-attached private inputs)
    U->>R: Fills contact, category, description + contact consent
    opt User wants to attach diagnostics
        U->>R: Previews summary & checks separate attachment opt-in
    end
    U->>R: Submits form
    R->>API: Sends validated payload
    API->>DB: Transaction (contact + requirement + consent_records)
    DB-->>API: Returns unique reference ID
    API-->>R: HTTP 201 + reference ID
    R->>U: Navigates to /thank-you with real reference ID
```

## 4. Journey 3: Direct Commercial Requirement (No Calculator Use)

1. Visitor navigates directly to `/requirements` from homepage or navbar.
2. Selects one of 12 commercial categories (e.g., *Qualified meeting generation* or *Software development*).
3. Completes required fields and explicit contact authorization.
4. Receives genuine `/thank-you` confirmation with `PENDING_VERIFICATION` status and unique reference.

## 5. Journey 4: Community, Contributor & Service-Provider Interest

1. Visitor navigates to `/network` from navbar, footer, or `/thank-you`.
2. **Community:** Clicks link to `https://www.jasconnect.co.in/community` (external official onboarding).
3. **Contributor / Provider:** Completes the Contributor Interest or Service-Provider Interest form with explicit consent.
4. Submission persists via `POST /api/network/interests` and displays genuine confirmation.
