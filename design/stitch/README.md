# Google Stitch Designs — JAS Funnel (`JAS-TOOL-001`)

This directory stores and organizes the owner-supplied Google Stitch design exports for the seven public pages of **JAS Funnel** (`tools.jasconnect.co.in`).

## Directory Structure

* `raw/` — Unmodified original Stitch export (`jas-funnel-stitch.zip/`, gitignored).
* `extracted/` — Safely extracted mirror of the Stitch export (gitignored).
* `pages/` — Organized 7-page layout references (`01-homepage` through `07-confirmation`), each with `desktop_1440px.html` and `mobile_390px.html` (tracked).
* `shared/` — Shared design system (`design-system.md`), brand/typography/icon/image asset status notes, and `references/` (22 moodboard inspiration PNGs, gitignored).
* `MANIFEST.md` — Exact source-to-target file mapping, sizes, and checksums/line counts.

## Critical Usage Rules

1. **Visual Reference Only:** Do **not** blindly copy Stitch `code.html` files into `src/app/` or `src/components/`.
2. **Replace Prototype Scripts & CDNs:** Remove `cdn.tailwindcss.com`, inline `<script id="tailwind-config">`, Google Fonts `<link>` tags, Material Symbols font links, and inline calculation mockups (`compute()`); replace with Next.js App Router, Tailwind CSS v4 tokens, `next/font/google`, `lucide-react`, `recharts`, and `@/lib/calculator` + `@/hooks/*`.
3. **Seven Public Pages Only:** `/`, `/funnel`, `/requirements`, `/about`, `/privacy`, `/terms`, `/thank-you`. Do **not** create `/network`; route all JAS Community links to `https://www.jasconnect.co.in/community`.

See [STITCH_DESIGN_INVENTORY.md](../../docs/03-design/STITCH_DESIGN_INVENTORY.md), [STITCH_COMPONENT_MAPPING.md](../../docs/03-design/STITCH_COMPONENT_MAPPING.md), and [FRONTEND_IMPLEMENTATION_PLAN.md](../../docs/03-design/FRONTEND_IMPLEMENTATION_PLAN.md).
