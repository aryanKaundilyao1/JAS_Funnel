# Design System — JAS Funnel & JAS Tools

## 1. Purpose

Establish the visual identity, token placeholders, typography rules, and accessibility standards for **JAS Funnel** (`JAS-TOOL-001`), aligned with [JAS Connect](https://www.jasconnect.co.in).

Related: [STITCH_PROMPTS.md](STITCH_PROMPTS.md) | [OWNER_DECISIONS.md](../07-governance/OWNER_DECISIONS.md)

## 2. Brand Token Status (`UNVERIFIED` — Pending Asset Extraction)

Exact production hex values, font families, and SVG logos from `https://www.jasconnect.co.in` are not yet present in this repository. **Do not invent exact production hex values.**

| Token Role                 | Brand Reference                                    | Status                                                  |
| :------------------------- | :------------------------------------------------- | :------------------------------------------------------ |
| **Primary Brand Color**    | Pantone Surf the Web (blue)                        | `UNVERIFIED` (exact hex pending owner/asset extraction) |
| **Accent / Growth Color**  | Ethereal Green                                     | `UNVERIFIED` (exact hex pending owner/asset extraction) |
| **Neutral Surface / Text** | Supporting light neutrals & high-contrast dark ink | `UNVERIFIED`                                            |
| **Typography**             | Main JAS website font stack                        | `UNVERIFIED`                                            |
| **Logo Assets**            | JAS Connect & JAS Tools wordmark / icon            | `UNVERIFIED`                                            |
| **Spacing & Radii**        | Main JAS website conventions                       | `UNVERIFIED`                                            |

## 3. Confirmed Design Principles (`JF-UI-001`, `JF-UI-002`)

- **Premium & Minimal:** Clean B2B SaaS aesthetic, generous whitespace, clear visual hierarchy.
- **Data-First Clarity:** Tabular numerals (`font-variant-numeric: tabular-nums`) for all financial and funnel figures.
- **Accessible Contrast:** WCAG 2.1 AA minimum (`>= 4.5:1` normal text, `>= 3:1` large text/UI controls).
- **Responsive First:** Side-by-side workspace on desktop (`>= 1024px`), clean stacked layout on tablet/mobile.
- **Print-Friendly:** Dedicated `@media print` styling for clean browser Save as PDF exports.

## 4. Approval Gate

All final UI screens will be designed by the Product Owner in **Google Stitch** using [STITCH_PROMPTS.md](STITCH_PROMPTS.md) and approved before frontend implementation begins.
