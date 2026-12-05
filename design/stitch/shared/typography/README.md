# Shared Typography — Status

All 14 Stitch HTML exports specify:
* Display / Headlines: `Archivo` (`600`, `700`)
* Body / UI Labels: `Lato` (`400`, `700`)
* Tabular Numerals / Mono: `Source Code Pro` (`500`) with `font-variant-numeric: tabular-nums`

No local font files were bundled in the export (loaded via Google Fonts CDN). In Next.js App Router, load via `next/font/google` in `src/app/layout.tsx`.
