# Page Structure & Routes — JAS Funnel

## 1. Purpose

Document every public route, its purpose, required sections, and future deferred routes (`JF-UI-001`, `JF-UI-002`).

Related: [USER_JOURNEYS.md](../01-product/USER_JOURNEYS.md) | [STITCH_PROMPTS.md](STITCH_PROMPTS.md)

## 2. Public Routes (MVP)

| Route                      | Page                                              | Status                                  |
| :------------------------- | :------------------------------------------------ | :-------------------------------------- |
| `/`                        | JAS Tools Homepage & Tool Directory               | `CONFIRMED`                             |
| `/funnel`                  | JAS Funnel Calculator (Proposed Canonical)        | `PROPOSED — PENDING OWNER APPROVAL`     |
| `/sales-funnel-calculator` | Legacy Slug (Redirect/Alias to `/funnel`)         | `PROPOSED — PENDING OWNER APPROVAL`     |
| `/requirements`            | Universal Business Requirement Intake             | `CONFIRMED`                             |
| `/network`                 | Community, Contributor & Service-Provider Network | `CONFIRMED`                             |
| `/about`                   | About JAS Tools & JAS Connect                     | `CONFIRMED`                             |
| `/privacy`                 | Privacy Policy & Consent Practices                | `CONFIRMED` (text pending legal review) |
| `/terms`                   | Terms of Use & Calculation Disclaimers            | `CONFIRMED` (text pending legal review) |
| `/thank-you`               | Genuine Submission Confirmation                   | `CONFIRMED`                             |

## 3. Route Section Breakdown

- **Shared Shell:** Sticky Navbar (JAS Tools logo, Tools, Calculator, Submit Requirement CTA, Network, About, link to `jasconnect.co.in`) + Footer (ecosystem links, `jasconnect.co.in/community`, Privacy, Terms, disclaimer).
- **`/` (Homepage):** Hero, Live Tool Card (`JAS Funnel`), Upcoming Tool Cards (`COMING SOON`), Business Requirement CTA, Community & Contributor Network introduction, JAS ecosystem overview.
- **`/funnel` (Calculator):** Intro header, Configuration (Currency, Period, Revenue, Context), Current Funnel & Conversion Inputs, Live Result Cards, Funnel Chart, Current-vs-Required Comparison, Revenue Gap Analysis, Scenario Simulator, Diagnostics & Action Plan, Export Bar, Optional Research Contribution, Requirement & JAS Assistance CTAs, Methodology & FAQ.
- **`/requirements`:** Standalone guided intake form (`<RequirementIntakeForm />`) accessible without using the calculator.
- **`/network`:** JAS Community card (`jasconnect.co.in/community`), Contributor Network interest form, Service-Provider interest form, eligibility & non-guarantee guidelines.
- **`/thank-you`:** Rendered **only** with verified submission reference (`REQ-...` or `NET-...`), status (`PENDING_VERIFICATION` / `REGISTERED`), next steps, Return to Tool CTA, Community link.

## 4. Deferred Administrative Routes (`DEFERRED`)

- `/admin/requirements`, `/admin/analytics`, `/admin/network`, `/admin/contributors` (require approved internal authentication; excluded from MVP).
