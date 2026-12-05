# JAS Funnel — Centralized Brand Asset Directory

> **Status:** `PENDING OFFICIAL BRAND ASSETS` — Do NOT invent or fabricate SVG logos, wordmarks, or unverified brand hex values.

This directory is the canonical location for official **JAS Connect / JAS Funnel** (`JAS-TOOL-001`) brand assets once provided or extracted from the verified brand source (`https://www.jasconnect.co.in`) with Product Owner approval.

---

## 1. Missing Official Brand Assets

| Asset File                      | Expected Purpose                                                   | Status                            |
| :------------------------------ | :----------------------------------------------------------------- | :-------------------------------- |
| `public/brand/jas-logo.svg`     | Primary full JAS Connect logo (light/default background)           | **MISSING — PENDING OWNER ASSET** |
| `public/brand/jas-wordmark.svg` | Horizontal JAS Connect wordmark for header/footer navigation       | **MISSING — PENDING OWNER ASSET** |
| `public/brand/jas-icon.svg`     | Square brand mark / emblem for compact UI contexts                 | **MISSING — PENDING OWNER ASSET** |
| `public/brand/favicon.ico`      | Browser tab favicon (and `src/app/favicon.ico` sync if applicable) | **MISSING — PENDING OWNER ASSET** |
| `public/brand/og-image.png`     | Open Graph / social share preview image (`1200x630`)               | **MISSING — PENDING OWNER ASSET** |

Until these files are supplied by the Product Owner, no synthetic or placeholder SVG brand logos may be committed to `public/brand/`.

---

## 2. Brand & Design Token Verification Status

| Token Category                                                                                                  | Source                                                            | Status                           | Notes                                                                                                                            |
| :-------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- | :------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| Brand Colors (`--color-surf-blue`, `--color-surf-blue-dark`, `--color-ethereal-green`, etc.)                    | `src/app/globals.css` / `design/stitch/shared/design-system.md`   | **PROVISIONAL (UNVERIFIED)**     | Derived from owner-approved Stitch design screens; pending final hex verification against official JAS Connect brand guidelines. |
| Surface, Ink & Semantic Status Colors (`--color-bg`, `--color-surface`, `--color-ink`, `--color-success`, etc.) | `src/app/globals.css` / `design/stitch/shared/design-system.md`   | **PROVISIONAL (UNVERIFIED)**     | Used for UI parity with Stitch screens; do not treat as finalized corporate brand palette without owner sign-off.                |
| Typography (`Archivo`, `Lato`, `Source Code Pro`)                                                               | `src/app/layout.tsx` (`next/font/google`) & `src/app/globals.css` | **PROVISIONAL (STITCH-ALIGNED)** | Loaded via `next/font/google`; pending final brand typography confirmation.                                                      |
