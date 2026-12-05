---
name: "JAS Tools"
description: "Editorial B2B utility design system for JAS Tools by JAS Connect, pairing provisional Surf the Web blue and Ethereal Green with crisp off-white surfaces."
---

## Overview

JAS Tools is a free business utility ecosystem created by JAS Connect, a B2B opportunity intelligence and managed GTM platform. The interface communicates immediate practical utility, editorial clarity, and commercial trustworthiness without feeling like a gated lead-capture funnel.

The aesthetic blends **Corporate / Modern** precision with **Minimalism**: generous whitespace, a disciplined 12-column editorial grid, high-contrast grotesque typography, tabular numerals for financial and pipeline metrics, and restrained 1px neutral borders.

## Colors

Because official Pantone hex values and logo files from JAS Connect could not be extracted from external brand assets, the primary **Surf the Web** blue and secondary **Ethereal Green** hex values below are **provisional** tokens derived from the provided reference preview.

- **Primary (Surf the Web Blue — Provisional):** `#1F3B8F` anchors primary CTAs, hero display headlines, the commercial requirement banner, and the shared footer.
- **Secondary (Ethereal Green — Provisional):** `#D8ECD6` (soft container) and `#2C4A2B` (accessible dark green ink) highlight the featured JAS Funnel card and supporting community surfaces.
- **Surfaces & Ink:** Soft off-white `#FAF9FC` grounds the page, pure white `#FFFFFF` elevates interactive cards and product previews, and deep charcoal `#1A1B21` ensures WCAG AA legibility.

```yaml
colors:
  surf-the-web: "#1F3B8F"
  ethereal-green: "#D8ECD6"
  ethereal-green-tint: "#F2F8F1"
  ethereal-green-ink: "#1E3A1D"
  success: "#2E6B34"
  on-success: "#FFFFFF"
  warning: "#9A5B00"
  warning-container: "#FEF3C7"
  error: "#B91C1C"
  error-container: "#FEE2E2"
  light:
    primary: "#1F3B8F"
    on-primary: "#FFFFFF"
    primary-container: "#002374"
    on-primary-container: "#FFFFFF"
    secondary: "#2C4A2B"
    on-secondary: "#FFFFFF"
    secondary-container: "#D8ECD6"
    on-secondary-container: "#1A361C"
    background: "#FAF9FC"
    on-background: "#1A1B21"
    surface: "#FAF9FC"
    on-surface: "#1A1B21"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F4F3F8"
    surface-container: "#EEEDF4"
    surface-container-high: "#E5E4EC"
    on-surface-variant: "#444651"
    outline: "#6E707D"
    outline-variant: "#D5D6E0"
```

## Typography

**Archivo** provides authoritative, tightly tracked grotesque headlines suited for editorial B2B positioning. **Lato** handles all body copy, navigation, and UI labels with high x-height legibility. **Source Code Pro** renders tabular numerical readouts and calculation identifiers.

All financial, pipeline, and percentage metrics use `tabular-nums` (`font-variant-numeric: tabular-nums`) so numbers align cleanly across cards and charts.

```yaml
typography:
  display-lg:
    fontFamily: "Archivo"
    fontSize: 68px
    fontWeight: 700
    lineHeight: 74px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.75px
  headline-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-md-mobile:
    fontFamily: "Archivo"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Archivo"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Archivo"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Lato"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Lato"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.8px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens target a `1440px` frame with a `1280px` maximum content width, 12-column grid, `24px` gutters, and generous `80px` horizontal outer margins (`32px` on tablet, `20px` on `390px` mobile). Every spacing decision adheres to an `8px` base unit (`4px` half-step for micro-alignments).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 80px
  section-sm: 48px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast and crisp 1px neutral borders** (`outline-variant`) rather than heavy drop shadows. Only the hero product preview frame uses a restrained ambient shadow (`0 12px 32px rgba(26, 27, 33, 0.06)`) to lift the interactive demonstration off the off-white canvas. Glassmorphism, backdrop blurs, and decorative gradients are strictly avoided.

## Shapes

Corner radii are moderate and business-like (`8px` to `12px`), avoiding oversized pill-shaped containers. Buttons and inputs use `8px` (`DEFAULT`); cards and product preview frames use `12px` (`md`); small status tags use `4px` (`sm`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp, purposeful, and capped between `150ms` and `250ms`. Interactive cards emphasize their border color on hover, and directional arrows translate `2px` on hover. All animations honor `prefers-reduced-motion: reduce`, with no looping background motion or scroll-jacking.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  card-hover:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  drawer-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, practical, and grounded. Never use hype ("Reimagine", "Revolutionize", "Seamlessly").
- **Capitalisation:** Sentence case for all headings, navigation links, buttons, and card titles; uppercase only for short section eyebrows (`label-sm` with tracking).
- **Action Labels:** Specific verb-led outcomes (`Explore free tools`, `Launch calculator`, `Submit a business requirement`).
- **Transparency:** Label all illustrative numbers clearly as `Example data` or `Illustrative example`, and never imply guaranteed commercial outcomes.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
