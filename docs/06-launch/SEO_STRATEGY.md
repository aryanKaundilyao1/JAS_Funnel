# SEO Strategy — JAS Funnel

## 1. Purpose

Maximize organic B2B discoverability for **JAS Funnel** and **JAS Tools** without compromising privacy or performance.

Related: [PAGE_STRUCTURE.md](../03-design/PAGE_STRUCTURE.md) | [DISTRIBUTION_STRATEGY.md](DISTRIBUTION_STRATEGY.md)

## 2. Technical SEO Foundations

- **Canonical URLs:** Set `<link rel="canonical">` on every route; `/sales-funnel-calculator` issues a permanent `301`/`308` redirect to `/funnel` (or canonicalizes cleanly per owner preference).
- **Metadata & OpenGraph:** Unique `<title>`, `<meta name="description">`, OpenGraph, and Twitter/LinkedIn cards per route.
- **Structured Data:** `SoftwareApplication` / `WebApplication` JSON-LD on `/funnel` (marked free, B2B business utility) and `FAQPage` JSON-LD for the Methodology & FAQ section.
- **Crawlability:** Clean `robots.txt` and dynamic `sitemap.xml` covering public routes (`/` , `/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`) and excluding `/thank-you` (`noindex`).

## 3. Keyword & Content Guardrails

- Target practical B2B intent terms (e.g., _sales funnel calculator_, _revenue gap calculator_, _B2B pipeline calculator_, _qualified meetings calculator_).
- **Note:** Do not claim verified monthly search volumes without running actual keyword research.
