# Google Stitch Design Prompts — JAS Funnel

## 1. Purpose

This document contains six standalone, copy-ready prompts (`STITCH-01` through `STITCH-06`) for the Product Owner to generate UI designs in **Google Stitch**. No frontend code will be written until these designs are generated and approved.

Related: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | [PAGE_STRUCTURE.md](PAGE_STRUCTURE.md)

> **Brand Note for All Prompts:** Reference JAS Connect (`https://www.jasconnect.co.in`), Pantone **Surf the Web** blue, **Ethereal Green**, clean neutral backgrounds, high-contrast typography, and WCAG AA accessibility.

---

## STITCH-01 — JAS Tools Homepage (`/`)

```text
Design a clean, premium B2B SaaS homepage for "JAS Tools" by JAS Connect (https://www.jasconnect.co.in) at tools.jasconnect.co.in.

Brand & Visual Direction:
- Use Pantone Surf the Web blue as the primary brand color, Ethereal Green as the secondary growth accent, crisp white/off-white surfaces, and dark slate ink for high-contrast readability.
- Generous whitespace, sharp modern typography, subtle borders, minimal shadows.

Visual Hierarchy & Sections:
1. Shared Top Navbar: JAS Tools logo on left; links: Tools, Sales Funnel Calculator, Submit Requirement, Network, About; right CTA button: "Visit JAS Connect". Mobile collapses into a clean hamburger drawer.
2. Hero Section: Headline "Practical B2B Growth Utilities — Free, Fast, No Sign-Up"; subheadline explaining JAS Tools by JAS Connect helps businesses plan pipeline, diagnose gaps, and submit commercial requirements; primary CTA "Open JAS Funnel Calculator", secondary CTA "Submit a Business Requirement".
3. Available Tools Directory:
   - Featured Live Tool Card: "JAS Funnel — Sales Funnel & Revenue Gap Calculator" (Badge: LIVE), tagline "Know your gap. Plan your growth.", brief 2-line description, CTA "Launch Calculator".
   - 3–4 Upcoming Tool Cards (Badge: COMING SOON, muted/disabled CTA): e.g., "GTM Readiness Assessment", "Outreach Capacity Planner", "B2B Deal Velocity Estimator".
4. High-Priority Commercial CTA Banner: "Need Help Closing Your Revenue Gap?" with button "Submit a Business Requirement" linking to /requirements.
5. Ecosystem & Network Section: Two-column card layout introducing "JAS Community" (linking to jasconnect.co.in/community) and "Contributor & Partner Network" (linking to /network).
6. Shared Footer: JAS Tools & JAS Connect links, Privacy, Terms, About, and planning-estimate disclaimer.

States & Accessibility:
- Mobile: Single-column stacked cards, touch-friendly 44px+ buttons.
- Keyboard focus rings clearly visible on all links and cards.
```

---

## STITCH-02 — JAS Funnel Calculator (`/funnel`)

```text
Design an interactive B2B web application screen for "JAS Funnel — Sales Funnel & Revenue Gap Calculator" (tools.jasconnect.co.in/funnel).

Brand & Visual Direction:
- Pantone Surf the Web blue primary, Ethereal Green accent for positive/growth metrics, clean light workspace, tabular numerals for all numbers.

Layout:
- Desktop (>=1024px): Two-column side-by-side workspace (Left ~42% scrollable input panel; Right ~58% sticky/live results, charts, and action plan).
- Mobile (<1024px): Stacked vertical layout with a compact sticky summary bar showing Revenue Gap & Required Deals.

Sections & Controls:
1. Tool Header: Title "JAS Funnel", tagline "Know your gap. Plan your growth.", discreet badge "100% Free • Browser-Side • No Sign-Up", Reset & "Save on Device / Clear Data" controls.
2. Left Input Panel (grouped in clean collapsible/card sections):
   - Configuration: Currency selector (USD, INR, GBP, EUR), Reporting Period (Monthly, Quarterly, Annual), Revenue Measurement definition, Optional Business Context (Industry, Country, Company Size, Business Model).
   - Revenue & Deal Inputs: Target Revenue, Current Expected Revenue, Average Deal Value, Optional Sales Cycle (days).
   - Current Funnel Activity (Optional): Current Prospects, Booked Meetings, Attended Meetings, Qualified Opportunities, Won Deals.
   - Conversion Assumptions (Numeric + Slider): Contact-to-Booking %, Attendance %, Qualification %, Opportunity Win %.
3. Right Results Workspace:
   - Mode Toggle: Segmented control switching "Incremental Gap" vs "Total Target".
   - Live KPI Result Cards: Revenue Gap (or Target), Required Deals, Required Qualified Opportunities, Required Attended Meetings, Required Booked Meetings, Required Prospects, Nominal Qualified Pipeline Value.
   - Interactive Visualization Workspace (clean, uncluttered card with toolbar + chart canvas + accessible table toggle):
     * Visualization Toolbar: Chart Type Selector (tabs/segmented pills for Funnel, Current vs Required Grouped/Horizontal Bar, Circular Revenue Progress, Pictorial Activity Scale, Scenario Comparison, and Conversion Sensitivity Line), Chart Settings popover trigger (orientation, show labels, show conversions, show comparison), Fullscreen expand toggle, and Chart Export Menu (SVG, PNG, CSV, Print).
     * Required Sales Funnel Chart: Clean horizontal/vertical funnel with proportional or illustrative width disclosure and conversion rates between stages.
     * Current vs Required Comparison Bar Chart: Grouped/horizontal bars comparing current activity vs required targets (shown only when compatible current data exists).
     * Circular Revenue Progress Donut: Target vs Expected Revenue ring (capped at 100% visually, with actual attainment % badge).
     * Pictorial Activity Scale: Clean icon-unit grid with explicit scale disclosure (e.g., 1 icon = 10 meetings) and max icons per row.
     * Scenario Comparison Chart & Delta Table: Side-by-side "Baseline vs Scenario" bars/deltas with interactive sliders and Reset button.
     * Conversion Sensitivity Line Chart: Clean line chart modeling required funnel volume across conversion rate or deal value sensitivity points.
     * Accessible Data Table Toggle: Screen-reader-friendly tabular fallback below or toggled inside the chart card.
   - Deterministic Diagnostics & Action Plan: Rule-based bottleneck cards (no fabricated industry benchmarks) and prioritized next steps.
   - Export Bar: "Copy Sales Plan", "Print / Save as PDF", and chart export options + planning-estimate disclaimer.
   - Bottom Conversion Strip: Optional "Contribute Anonymous Banded Benchmarks" toggle + Primary CTA "Need help hitting these numbers? Submit a Business Requirement" + Community link.

States:
- Impossible/Unavailable State: Clear amber/red inline banner when Average Deal Value is 0 or a required conversion rate is 0% (no NaN/Infinity), plus clean empty/unavailable chart state cards when a selected chart lacks compatible inputs (e.g., no current activity or no scenarios).
- Zero Target State: Clean zeroed cards with N/A attainment.
- Mobile Layout: Stacked vertical workspace with horizontal-scrollable chart type pills, compact sticky summary bar (Revenue Gap & Required Deals), and touch-friendly 44px+ controls.
- Print View: Clean report layout hiding navbars, sliders, and interactive toolbars.
```

---

## STITCH-03 — Business Requirement Submission (`/requirements`)

```text
Design a trustworthy, high-converting B2B intake page for "Submit a Business Requirement" (tools.jasconnect.co.in/requirements).

Brand & Visual Direction:
- Pantone Surf the Web blue, Ethereal Green confirmation accents, clean single-column centered form card (max-width 760px) with a calm, credible B2B tone.

Sections & Fields:
1. Header: Title "Tell Us What Your Business Needs", subtitle explaining JAS Connect verifies legitimate commercial requirements for managed GTM or authorized introductions. Works standalone without using the calculator.
2. Contact & Company Section (Required): Full Name, Work Email, Company Name. Optional expandable/secondary: Designation, Phone, Company Website, Industry, Country, Company Size.
3. Requirement Details:
   - Required: Requirement Category dropdown (12 categories: Customer acquisition, Lead generation, Qualified meeting generation, Marketing services, CRM & sales software, Software development, Recruitment, Suppliers & procurement, Business partnerships, Business consulting, Funding connections, Other), Requirement Description textarea.
   - Optional Commercial Context: Products/services offered, Target markets, Estimated budget range + currency, Purchasing timeline, Desired outcome.
4. Optional Diagnostic Attachment (only shown if coming from calculator): Unchecked checkbox "Include a summary of my calculator results" with an expandable preview box showing exact fields to be shared.
5. Explicit Permissions (ALL optional checkboxes unchecked by default):
   - Required checkbox: "I authorize JAS Connect to contact me regarding this business requirement."
   - Optional unchecked checkboxes: JAS Community interest, Contributor network interest, Service-provider interest, Optional marketing updates.
6. Submit Button: "Submit Business Requirement".

States:
- Loading: Disabled button with spinner "Submitting securely...".
- Validation Error: Clear inline field errors.
- Duplicate/Server Error: Non-destructive alert banner preserving all typed inputs.
```

---

## STITCH-04 — Community & Contributor Network (`/network`)

```text
Design a clean ecosystem participation page for "JAS Community & Network" (tools.jasconnect.co.in/network).

Sections:
1. Hero Header: "Connect with the JAS B2B Ecosystem".
2. Card 1 — Existing JAS Community: Explains founder/operator community benefits and features a prominent external CTA button "Join JAS Community" linking to https://www.jasconnect.co.in/community (clearly noting external onboarding).
3. Card 2 — Contributor Network (Interest Registration): Explains how professionals can register interest in sharing authorized commercial insights/opportunities. Includes form: Full Name, Email, Company, Designation, Industry Expertise, Geographic Coverage, LinkedIn (optional), Opportunity Categories, Guidelines agreement checkbox, Submit. Clearly states MVP registers interest only (no rewards/marketplace yet).
4. Card 3 — Business & Service-Provider Network (Interest Registration): Explains registration for B2B providers. Includes form: Company Identity, Industry, Products/Services, Capabilities, Target Customers, Target Geographies, Minimum Engagement Value, Opportunity Categories, Submit. Clearly states no guaranteed introductions.
5. States: Loading, validation error, and inline confirmation with reference ID on success.
```

---

## STITCH-05 — About Page (`/about`)

```text
Design an editorial, trustworthy "About JAS Tools" page (tools.jasconnect.co.in/about).

Sections:
1. Hero: "Why We Built JAS Tools" — explaining JAS Connect's mission (B2B opportunity intelligence, prioritization, and managed GTM).
2. Ecosystem Overview: How free utilities like JAS Funnel deliver operational value while enabling voluntary commercial requirements and market intelligence.
3. Privacy-First Commitment: Visual 3-card summary explaining "Browser-Side Math", "No Hidden Lead Capture", and "Explicit Purpose-Specific Consent".
4. CTAs: "Try JAS Funnel", "Submit a Requirement", and "Explore JAS Connect (jasconnect.co.in)".
```

---

## STITCH-06 — Shared Navigation, Footer, Chart Overlays & Supporting Pages (`/privacy`, `/terms`, `/thank-you`)

```text
Design the shared layout chrome, reusable visualization overlays/states, and supporting utility pages for JAS Tools:

1. Shared Navbar & Footer: Consistent across all routes; clear link to main JAS Connect site and JAS Community; mobile-friendly drawer.
2. Reusable Visualization Overlays & States:
   - Chart Settings Popover / Panel: Clean floating panel with toggles for Orientation (Vertical/Horizontal), Show Data Labels, Show Conversion Rates, Show Comparison, and Reset Preferences.
   - Fullscreen Visualization Modal / Overlay: High-contrast modal canvas with chart title, mode badge, interactive chart area, accessible data table toggle, export menu, and Escape/Close button.
   - Chart Export Menu: Clean dropdown with SVG, PNG, CSV, and Print options + discreet JAS Funnel attribution note.
   - Reusable Chart Empty / Unavailable State: Calm neutral card with icon, clear reason (e.g., "Provide compatible current funnel counts to view comparison"), and one-click fallback action button.
3. /privacy & /terms: Clean, readable legal typography (max-width 800px) with table of contents, clear notice version badge (e.g., "Notice Version: Pending Legal Review"), and structured sections covering local calculator storage, analytics, research bands, and requirement consent.
4. /thank-you: Centered confirmation card shown ONLY after real backend persistence. Displays: Ethereal Green check icon, "Submission Received", Submission Reference Code badge (e.g., REQ-2026-8F4A2C), Status badge ("PENDING_VERIFICATION"), "What Happens Next" 3-step list, and CTAs: "Return to JAS Funnel" and "Explore JAS Community".
```
