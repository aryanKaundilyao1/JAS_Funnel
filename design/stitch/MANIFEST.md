# Stitch Design Manifest — JAS Funnel (`JAS-TOOL-001`)

Source archive/directory: `design/stitch/raw/jas-funnel-stitch.zip/` (`8.9 MB` total: `1` design system doc, `14` HTML screens across `7` pages, `22` visual inspiration PNGs).

## 1. Seven-Page Screen Mapping

| Page ID | Target Route | Organized Directory | Original Desktop (`1440px`) Source | Desktop Lines | Original Mobile (`390px`) Source | Mobile Lines |
| :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| `STITCH-01` | `/` | `pages/01-homepage/` | `jas_tools_homepage_desktop_1440px/code.html` | 812 | `jas_tools_homepage_mobile_390px/code.html` | 550 |
| `STITCH-02` | `/funnel` | `pages/02-calculator/` | `jas_funnel_sales_intelligence_workspace_desktop_1440px/code.html` | 1224 | `jas_funnel_sales_intelligence_workspace_mobile_390px/code.html` | 360 |
| `STITCH-03` | `/requirements` | `pages/03-requirements/` | `jas_tools_submit_a_requirement_desktop_1440px/code.html` | 847 | `jas_tools_submit_a_requirement_mobile_390px/code.html` | 247 |
| `STITCH-04` | `/about` | `pages/04-about/` | `jas_tools_about_desktop_1440px/code.html` | 690 | `jas_tools_about_mobile_390px/code.html` | 283 |
| `STITCH-05` | `/privacy` | `pages/05-privacy/` | `jas_tools_privacy_policy_desktop_1440px/code.html` | 916 | `jas_tools_privacy_policy_mobile_390px/code.html` | 487 |
| `STITCH-06` | `/terms` | `pages/06-terms/` | `jas_tools_terms_of_use_desktop_1440px/code.html` | 749 | `jas_tools_terms_of_use_mobile_390px/code.html` | 457 |
| `STITCH-07` | `/thank-you` | `pages/07-confirmation/` | `jas_tools_submission_confirmation_desktop_1440px/code.html` | 473 | `jas_tools_submission_confirmation_mobile_390px/code.html` | 379 |

## 2. Shared Assets & References

| Item | Organized Path | Original Source | Status |
| :--- | :--- | :--- | :--- |
| Design System | `shared/design-system.md` | `jas_tools_design_system.md` (229 lines) | Provisional tokens (`Surf the Web` `#1F3B8F`, `Ethereal Green` `#D8ECD6` / `#2C4A2B`) |
| Inspiration PNGs (22 files) | `shared/references/image_*.png` | `image_*/screen.png` (~8.5 MB total) | Moodboard references only; **0** rendered screenshots of the 14 generated HTML pages |
| Brand Logos | `shared/brand/` | Not included in export | **MISSING** — currently Stitch HTML uses an inline text badge (`JAS`) |
| Component Sticker Sheets | Not present | Referenced as `components/*.html` in `jas_tools_design_system.md` | **MISSING** — components are embedded directly inside the 14 `code.html` files |
| Typography | `shared/typography/` | Google Fonts (`Archivo`, `Lato`, `Source Code Pro`) | External CDN in HTML; will use `next/font/google` in implementation |
| Icons | `shared/icons/` | `Material Symbols Outlined` CDN | External font in HTML; ~55 icons to map to `lucide-react` |
| Images | `shared/images/` | None referenced (`<img src>` count = 0 across all 14 files) | Self-contained CSS/SVG visuals |
