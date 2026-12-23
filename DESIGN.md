# Design System Specification: Harborclaw (`harborclaw.ai`)

> **Status:** Authoritative visual specification for `harborclaw.ai` (Step 1 baseline & target system).
> **Applies to:** All public HTML pages (`/en/*`, `/zh-tw/*`) and build-time OG cards (`src/lib/og.ts`).
> **Existing Token Anchor:** `src/styles/tokens.css` ("Roaster Lab") and `src/components/Coffee.astro` + `src/styles/coffee.css`.

---

## 1. Visual Theme & Atmosphere

Harborclaw is a **personal, automated AI-pricing radar and experimental lab notebook** run by AI agents with transparent human interventions. Its visual language — **Roaster Lab Editorial** — unifies two distinct registers already proven on `/coffee/`:

1. **Warm Paper Editorial Credibility:** Every page sits on warm alabaster paper (`#faf9f6`) with charcoal ink (`#1b1b1b`) and crisp `1px` warm-stone hairlines (`#d9d6cf`). It reads like a printed technical ledger or independent research monograph — never a venture-backed SaaS marketing funnel.
2. **Drafting-Sheet Technical Precision:** Dense data surfaces (`/radar/`, `/calculator/`, `/changes/`) are organized by full-width hairline rules, numbered monospace indexes (`01`, `02`, `03`), strict tabular numerals, and square `0px` geometry. The visitor sees the structure and provenance of every figure (`verified_at`, `source_url`, `CC BY 4.0`).

**Key Characteristics:**
- **Light-only calm** (`color-scheme: light`): no dark mode toggle, no dark marketing bands, no ambient glows or neon gradients.
- **Zero-radius precision** (`--radius: 0`): sharp square corners across buttons, cards, tables, inputs, and badges; circles (`50%`) are reserved solely for status/roast dots, and pill radii (`99px`) only for compact inline metadata chips where semantically distinct.
- **Single chromatic accent:** Terracotta rust (`#b0401a`) marks active navigation, inline links, selected states, and the single primary checkout CTA — carrying meaning through restraint.
- **Hand-crafted human warmth in small doses:** Organic SVG line art (e.g., the hand-drawn cups and roast curve on `/coffee/`) provides visual memory without breaking the flat hairline system.
- **Zero-bloat performance aesthetic:** Static HTML/CSS first (zero third-party scripts, zero third-party font CDNs, zero cookies, own JS strictly `<= 15 KB` off-calculator and `<= 10 KB` on `/calculator/`, `0 B` JS on `/coffee/`).

---

## 2. Color Palette & Roles

All existing tokens in `src/styles/tokens.css` are preserved as the foundation. Tokens marked *(new — Step 2)* extend the system for dense tables, changelog deltas, and subtle hover states while maintaining WCAG 2.1 AA+ contrast (verified mathematically).

### Brand & Accent
| Semantic Name | CSS Token | Hex | Contrast (Verified) | Functional Role |
| --- | --- | --- | --- | --- |
| **Terracotta Rust** | `--c-accent` | `#b0401a` | `5.55:1` on `#faf9f6`, `5.84:1` on `#fff` | Primary interactive accent: inline links, active nav state, selected tier top bar, primary CTA fill, disclaimer left rule |
| **Burnt Terracotta** | `--c-accent-hover` *(new — Step 2; currently hardcoded in `coffee.css`)* | `#8f3314` | `7.92:1` with `#fff` | Hover/active fill for primary filled CTAs and underlined link hover state |
| **Paper on Accent** | `--c-on-accent` | `#ffffff` | `5.84:1` on `#b0401a` | Label text inside terracotta-filled buttons, selected badges, and active segmented controls |
| **Focus Blue** | `--c-focus` | `#0b57d0` | `6.07:1` on `#faf9f6` | Keyboard `:focus-visible` outlines (`3px solid`, `2–3px` offset) — never repurposed as a decorative brand color |

### Surfaces & Hairlines
| Semantic Name | CSS Token | Hex | Contrast / Role | Functional Role |
| --- | --- | --- | --- | --- |
| **Alabaster Paper** | `--c-bg` | `#faf9f6` | Primary page canvas | Default background for `<body>`, header, footer, and reading bands |
| **Pure Sheet** | `--c-surface` | `#ffffff` | Elevated step 1 | Active/selected cards, form inputs, segmented control idle state, sticky action bar, elevated data panels |
| **Warm Stone** | `--c-surface-subtle` *(new — Step 2)* | `#f3f1eb` | Subtle interactive surface | Table row hover fill, quiet metadata chips, code/path inline pills (`/data/v1/`) |
| **Warm Parchment** | `--c-warm` | `#f6ecd9` | Highlighted band | Table column header (`thead th`) fill, verbatim disclaimer banner, legal draft notice, Coffee Pass callout, cup halos |
| **Drafting Hairline** | `--c-line` | `#d9d6cf` | Structural grid rule | `1px` borders for table cells, header/footer dividers, column splits, fieldset frames, secondary controls |
| **Ledger Rule** | `--c-line-strong` *(new — Step 2)* | `#1b1b1b` | Section anchor rule | `1px` high-contrast dividers opening major sections (`.tiers`, `.roaster`, `.sum`, table `thead` bottom rule, chart baseline) |

### Typography Ink
| Semantic Name | CSS Token | Hex | Contrast (Verified) | Functional Role |
| --- | --- | --- | --- | --- |
| **Roaster Ink** | `--c-ink` | `#1b1b1b` | `16.36:1` on `#faf9f6`, `17.22:1` on `#fff`, `14.70:1` on `#f6ecd9` | All headings, primary body prose, table data cells, brand wordmark, SVG strokes |
| **Muted Slate-Taupe** | `--c-muted` | `#5b5b57` | `6.48:1` on `#faf9f6`, `6.82:1` on `#fff`, `5.82:1` on `#f6ecd9` | Secondary labels, language links, footer copy, captions, verification metadata, numbered index markers (`01`, `02`, `03`) |

### Semantic & Domain Accents
| Semantic Name | CSS Token | Hex | Contrast (Verified) | Functional Role |
| --- | --- | --- | --- | --- |
| **Light Roast** | `--c-roast-1` | `#d9a54f` | Decorative / chart stop | Drip tier liquid fill, roast dot (paired with `1px solid #1b1b1b` ring), roast curve start |
| **Medium Roast** | `--c-roast-2` | `#9c592a` | Decorative / chart stop | Americano tier liquid fill, roast dot, dashed Coffee Pass border |
| **Dark Roast** | `--c-roast-3` | `#4a2a1a` | Decorative / chart stop | Pour Over tier liquid fill, roast dot, roast curve end |
| **Price Drop Ink** | `--c-down` *(new — Step 2)* | `#1f6b45` | `6.14:1` on `#faf9f6`, `5.69:1` on `#e8f3ec` | Price decreases, API savings deltas on `/changes/` and `/calculator/` (always paired with `↓` or `-` glyph — never color-only) |
| **Price Drop Wash** | `--c-down-soft` *(new — Step 2)* | `#e8f3ec` | Background tint | Pill/badge fill behind `--c-down` delta labels |
| **Price Step-Up Ink** | `--c-up` *(new — Step 2)* | `#9e2a2b` | `7.07:1` on `#faf9f6`, `6.39:1` on `#faeaea` | Price increases / scheduled step-ups on `/changes/` (always paired with `↑` or `+` glyph — never color-only) |
| **Price Step-Up Wash** | `--c-up-soft` *(new — Step 2)* | `#faeaea` | Background tint | Pill/badge fill behind `--c-up` delta labels |
| **Scheduled / Caution Ink** | `--c-amber-ink` *(new — Step 2)* | `#7a4a12` | `6.36:1` on `#f6ecd9` | Upcoming effective-date badges or "manual/unverified" indicators on `--c-warm` ground |

### OG Card Surface Alignment (Step 2)
`src/lib/og.ts` currently renders legacy dark navy (`#0f1b2d`) + cyan (`#7fd1c7`). Step 2 should align OG cards (`1200x630`) to the Roaster Lab ledger palette: `#faf9f6` background, `#1b1b1b` headline ink, `#b0401a` kicker badge & top `6px` rule, `#5b5b57` subtitle, and `#d9d6cf` hairline footer bar.

---

## 3. Typography Rules

### Font Licensing & Zero-Third-Party Policy
Every typeface specified for Harborclaw MUST allow free commercial and personal web use without per-seat or pageview licensing, and MUST respect Harborclaw's privacy/perf contract (no Google Fonts or external font CDN requests; zero full-CJK webfont downloads over the wire).

| Role | Token | Primary Stack (Zero-Download Default) | Optional Self-Hosted Webfont Upgrade (Latin + Numerals Only, `public/fonts/*.woff2`) | Explicit License |
| --- | --- | --- | --- | --- |
| **UI, Display & Body Sans** | `--font-sans` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif` | **Inter** (Variable, optical size enabled, weights 300–700, Latin subset `~25 KB` woff2) prepended ahead of the CJK system stack | **Inter:** SIL Open Font License 1.1 (OFL-1.1). **Noto Sans TC:** SIL OFL 1.1 (build-time OG subset in `assets/fonts/OFL.txt`). **OS Fonts** (`SF Pro`, `PingFang TC`, `Segoe UI`, `Microsoft JhengHei`): end-user OS system fonts, zero redistribution. |
| **Technical, Tables & Labels Mono** | `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace` | **IBM Plex Mono** (weights 400, 500, 600, 700, Latin + numeric subset) | **IBM Plex Mono:** SIL OFL 1.1. **Liberation Mono:** SIL OFL 1.1. **OS Fonts:** end-user OS system fonts. |
| **Editorial Tagline Serif (EN Only)** | `--font-serif` | `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif` | **Source Serif 4** (Italic 400 subset for short English taglines/quotes only) | **Source Serif 4:** SIL OFL 1.1. **OS Fonts:** end-user OS system fonts. |

> **Strictly Prohibited Fonts:** Never use proprietary/commercial fonts from design references (e.g., Copernicus, Styrene, Anthropic Sans/Serif/Mono, Saans, Px Grotesk, Apercu, GT Planar, Futura, Helvetica Neue web licenses). Never load fonts from `fonts.googleapis.com` or any third-party CDN.

### Type Scale & Hierarchy

| Role / Token | Size | Weight | Line Height (`en` / `zh-tw`) | Letter Spacing | Family | Usage |
| --- | --- | --- | --- | --- | --- | --- |
| **Display H1** (`--fs-3xl`) | `clamp(2.2rem, 6vw, 4.4rem)` (`35.2px–70.4px`) | `300` (Light) | `1.05` (`en`) / `1.18` (`zh-tw`) | `-0.03em` (`en`) / `-0.01em` (`zh-tw`) | `--font-sans` | Hero H1 on `/coffee/` and landing page |
| **Page H1** (`--fs-page-h1`, *new*) | `clamp(1.85rem, 3.6vw, 2.8rem)` (`29.6px–44.8px`) | `400` (Regular) | `1.12` (`en`) / `1.22` (`zh-tw`) | `-0.02em` (`en`) / `0` (`zh-tw`) | `--font-sans` | Utility pages (`/radar/`, `/changes/`, `/calculator/`, `/roles/`, `/about/`, legal pages) so dense pages don't waste 120px on oversized light display type |
| **Stat / Price Display** (`--fs-2xl`) | `2.8rem` (`44.8px`) | `300` | `1.0` | `-0.03em` | `--font-sans` + `tnum` | Coffee tier prices (`US$3`, `US$5`, `US$10`), key home radar counters |
| **Section H2** (`--fs-xl`) | `1.5rem` (`24px`) | `600` | `1.25` (`en`) / `1.35` (`zh-tw`) | `-0.01em` (`en`) / `0` (`zh-tw`) | `--font-sans` | Major sections (`API prices`, `Consumer plans`, `Estimated cost per month`) |
| **Editorial Tagline** (`--fs-xl` EN / `--fs-lg` ZH) | `1.5rem` (`24px`) / `1.15rem` (`18.4px`) | `400` italic (`en`) / `600` normal (`zh-tw`) | `1.2` / `1.35` | `0` | `--font-serif` (`en`) / `--font-sans` (`zh-tw`) | Short editorial taglines (`.tag` on `/coffee/`), pull quotes |
| **Lead / Card Title** (`--fs-lg`) | `1.15rem` (`18.4px`) | `600`–`700` | `1.45` (`en`) / `1.55` (`zh-tw`) | `0` | `--font-sans` | Page intro leads, tier names, change entry titles |
| **Body Prose** (`--fs-md`) | `1rem` (`16px`) | `400` | `1.55` (`en`) / `1.70` (`zh-tw`) | `0` | `--font-sans` | All reading prose, descriptions, feature bullets |
| **Compact UI & Table Cells** (`--fs-sm`) | `0.875rem` (`14px`) | `400`–`500` | `1.45` (`en`) / `1.60` (`zh-tw`) | `0` | `--font-sans` (prose) / `--font-mono` (nav, dates, IDs) | Table body cells, disclaimer banner, footer links, form labels, nav links |
| **Eyebrow / Table Header / Index** (`--fs-xs`) | `0.75rem` (`12px`) | `500`–`600` | `1.35` | `+0.14em` (`--track-label` kickers) / `+0.06em` (table `th`) | `--font-mono` | Uppercase kickers (`PLANS · CHOOSE A CUP`), `thead th`, column indexes (`01`, `02`, `03`), badges |

### Bilingual `en` + `zh-tw` Typography Rules
1. **No faux-italic CJK:** Never apply `font-style: italic` to `zh-TW` text. Always override `:lang(zh-TW)` / `:lang(zh)` italic serif styles to upright semi-bold sans (`font-style: normal; font-family: var(--font-sans); font-weight: 600;`), following `.coffee:lang(zh) .tag`.
2. **CJK Tracking & Line Height:** Never use tight negative letter-spacing below `-0.01em` on CJK headings, and never use wide uppercase tracking (`0.14em`) on long Traditional Chinese sentences (reserve `0.08em–0.10em` max for short 2–6 char CJK kickers like `方案 · 選一個杯型`). Give `zh-TW` body copy slightly more breathing room (`line-height: 1.70` vs `1.55` in English).
3. **Tabular Numerals Everywhere:** All prices (`$0.75`, `$40`, `US$10`), dates (`2026-12-21`), token counts (`900K`, `36M`), and percentages (`70%`) MUST apply `font-variant-numeric: tabular-nums;` (`font-feature-settings: "tnum"`).
4. **Mixed Script Spacing & Wrapping:** Use `overflow-wrap: break-word` for long model IDs/URLs inside narrow prose, and `word-break: keep-all` or `white-space: nowrap` on short CJK labels (`來源`, `每月`, `月繳`, `驗證日期`) inside tables so 2-character headers or links NEVER stack vertically (`來` / `源`).
5. **Traditional Chinese Purity:** All `zh-tw` UI copy is CI-verified by `opencc-js` (`tests/content.test.ts`); every new UI label MUST use authentic Taiwan Traditional Chinese terminology (e.g., 驗證日期, 來源, 計費方式, 每百萬輸入 token) and regenerate the OG font subset (`node scripts/subset-font.mjs`) whenever new CJK glyphs appear in titles/descriptions.

---

## 4. Component Stylings

Every component uses `border-radius: 0` (`--radius: 0`), `1px` hairlines (`--bw: 1px`), and zero drop shadows.

### 4.1 Site Header & Navigation (`header.site`)
- **Current baseline issues:** Brand, main nav, and language switcher stack into 3 separate rows on desktop; default browser underlines appear on every nav link; stacked chrome + disclaimer consumes ~40% of mobile viewport height.
- **Target Specification:**
  - **Top bar (single horizontal row on desktop `>= 768px`, clean 2-row compact header on mobile):**
    - Left: Brand wordmark `.brand` (`HARBORCLAW`, `600`, `--fs-sm`, `--font-mono`, `letter-spacing: 0.14em`, `text-transform: uppercase`, no underline, `--c-ink`).
    - Center/Left-adjacent: `nav.main` horizontal flex list (`gap: var(--sp-4)`), `--font-mono`, `500`, `--fs-sm`, `--c-ink`, `text-decoration: none` at rest, `1px` bottom underline on `:hover`.
    - Active page (`[aria-current="page"]`): `--c-accent` text, `700` weight, `2px solid var(--c-accent)` bottom indicator bar.
    - Right-aligned: `nav.lang` inline segmented/piped toggle (`English | 繁體中文`, `--fs-xs`, `--font-mono`), active locale styled in `--c-ink` `700` with `1px solid var(--c-line)` box or bottom rule; inactive locale in `--c-muted` with hover to `--c-ink`.
  - **Disclaimer Strip (`.disclaimer`):**
    - Preserves verbatim text (`src/i18n/disclaimer.ts`) and `class="disclaimer"` selector (required by tests).
    - Styling: full `.wrap` width, `--c-warm` fill, `3px solid var(--c-accent)` left border, compact padding (`var(--sp-2) var(--sp-3)`), `--fs-xs` (`12.5px–13px`) on mobile / `--fs-sm` (`13.5px–14px`) on desktop, tight `line-height: 1.45` so it remains legible and prominent without swallowing half the mobile viewport.

### 4.2 Buttons & Interactive Controls
- **Primary Action CTA (`.cta` / `.btn-primary`):**
  - Fill `--c-accent` (`#b0401a`), label `--c-on-accent` (`#fff`), `700`, `--fs-sm` or `--fs-md`, `padding: var(--sp-3) var(--sp-5)`, `min-height: 44px`, `border: 1px solid var(--c-accent)`, `border-radius: 0`, `text-decoration: none`.
  - Hover: `--c-accent-hover` (`#8f3314`). Focus: `3px solid var(--c-focus)`, `outline-offset: 2px`.
  - Strictly ONE primary filled CTA per viewport/flow (e.g., `/coffee/` sticky summary bar).
- **Secondary / Preset Button (`.calc-presets button`, `.btn-secondary`):**
  - Fill `--c-surface` (`#fff`), border `1px solid var(--c-ink)`, label `--c-ink`, `--font-mono` or `--font-sans` `500`, `--fs-sm`, `padding: var(--sp-2) var(--sp-3)`, `min-height: 40px`, `border-radius: 0`.
  - Hover: `--c-warm`. Active/Selected preset (`aria-pressed="true"`): `--c-ink` fill, `--c-surface` text (distinct from primary checkout terracotta).
- **Segmented Control (`.seg` — e.g., Monthly / Annual toggle on `/coffee/`):**
  - Joined square buttons (`margin-left: -1px`, `1px solid var(--c-line)`), idle `--c-surface` fill + `--c-ink` label; checked `:has(:checked)` switches to `--c-accent` fill + `--c-on-accent` label + `--c-accent` border. Zero JS (`input[type=radio]` + CSS `:has()`).
- **Text & Provenance Links:**
  - Standard prose links: `--c-accent`, `text-decoration: underline`, `text-underline-offset: 3px`, `text-decoration-thickness: 1px`; hover shifts to `--c-accent-hover` and `2px` underline thickness.
  - External provenance links (`Source` / `來源` in tables): compact monospace or small sans link with `white-space: nowrap`, subtle trailing arrow `↗` (via CSS or accessible markup), `--c-accent`.

### 4.3 Data Tables (`/radar/` and `/calculator/`)
- **Current baseline bugs fixed by this spec:**
  - Never apply uppercase warm header styling to `<th scope="row">`! Scope column header rules strictly to `thead th` (not bare `th`).
  - Eliminate vertical wrapping of dates (`2026-12-21`) and short CJK cells (`來源`, `每月`, `月繳`).
- **Target Specification:**
  - Container: `.tblwrap` spans full `wide` column (`1240px`) on `/radar/` and `/calculator/`, with `overflow-x: auto`, subtle right-edge scroll cue on mobile when `scrollWidth > clientWidth`, and `1px solid var(--c-line)` framing.
  - **Column Headers (`thead th`):** Background `--c-warm`, bottom border `1px solid var(--c-line-strong)`, cell borders `1px solid var(--c-line)`, `font: 600 var(--fs-xs) var(--font-mono)`, `letter-spacing: 0.06em`, `text-transform: uppercase` (EN only; `text-transform: none` has no effect on CJK), `white-space: nowrap`, `padding: var(--sp-2) var(--sp-3)`. Sticky top (`position: sticky; top: 0`) inside tall desktop tables where practical.
  - **Row Headers (`tbody th[scope="row"]`):** Background `--c-surface` (not `--c-warm`), normal case (`text-transform: none`), `--font-sans` `600`, `--fs-sm`, `--c-ink`. Sub-descriptions (`<small>`) in `--c-muted`, `400`, `--fs-xs`.
  - **Body Cells (`tbody td`):** Background `--c-surface`, `1px solid var(--c-line)` horizontal rules (lighter vertical gridlines or horizontal-only hairline ledger style for calmer scanning), `padding: var(--sp-2) var(--sp-3)`, `vertical-align: top`. Row hover: `--c-surface-subtle` (`#f3f1eb`).
  - **Column Alignment & Wrapping Contract:**
    - `Vendor`: `font-weight: 600`, `white-space: nowrap`.
    - `Model` / `Plan`: `--font-mono` (API model IDs) or `--font-sans` `500` (consumer plan names), `min-width: 11rem`.
    - `Price` / `Cost`: `text-align: right`, `--font-mono`, `font-variant-numeric: tabular-nums`, `font-weight: 600`, `white-space: nowrap`.
    - `Unit` / `Billing`: `white-space: nowrap` on desktop (`min-width: 8.5rem` EN / `7.5rem` ZH-TW).
    - `Tier / Condition`: flexible width, normal prose wrapping (`max-width: 34ch`).
    - `Verified`: `--font-mono`, `font-variant-numeric: tabular-nums`, `--c-muted`, `white-space: nowrap`.
    - `Source`: `text-align: right`, `white-space: nowrap`, `min-width: 4.5rem`.
  - **Table Captions (`caption`):** `caption-side: top`, `text-align: left`, `--fs-sm`, `--c-muted`, `padding-bottom: var(--sp-2)`, constrained so it never clips horizontally on mobile.

### 4.4 Form Inputs & Calculator Controls (`/calculator/`)
- **Checkboxes & Range Sliders:** Explicitly set `accent-color: var(--c-accent)` globally on `.calc input` (fixes the jarring browser-default blue checkbox/slider seen in the baseline screenshot).
- **Numeric Inputs (`input[type="number"]`):** Square `0px` corners, `1px solid var(--c-ink)` border, `--c-surface` background, `--font-mono` + `tabular-nums`, `min-height: 42px`, `padding: var(--sp-2) var(--sp-3)`, width `14rem` (not stretched arbitrarily). Group input fields in a clean responsive 3-column horizontal bar on desktop (`grid-template-columns: repeat(3, minmax(0, 1fr))`) so the user sees Inputs + Results without scrolling 1,000px.
- **Model Picker Fieldset:** `1px solid var(--c-line)` border, `--c-surface` background, uppercase mono `<legend>`, 2-column (or 3-column on wide) aligned checkbox rows (`display: flex; align-items: flex-start; gap: var(--sp-2)` so multi-line labels never wrap underneath the checkbox!).
- **Comparison Callouts (`#calc-versus`, `.calc-price-only`):** Structured hairline ledger rows with price-drop delta highlighted in `--c-down` on `--c-down-soft`, keeping `.calc-price-only` with its `3px solid var(--c-accent)` left bar on `--c-warm` ground.

### 4.5 Editorial Cards, Changelog Rows & Badges
- **Index / Feature Grid Cards (Home & `/roles/`):**
  - Placed in a hairline-divided grid (`border-top: 1px solid var(--c-line-strong)`, internal `1px solid var(--c-line)` dividers — matching `/coffee/`'s `.tiers` rhythm) with numbered mono indexes (`01`, `02`, `03`, `04`), uppercase mono kicker, crisp title, 1–2 sentence description, and a subtle trailing link (`→`). Zero box-shadow, zero rounded corners.
- **Changelog / Signal Rows (`/changes/`):**
  - Replaces bare bullet list with hairline-ruled ledger rows (`border-top: 1px solid var(--c-line)`, `padding: var(--sp-4) 0`):
    - Left metadata column: ISO date (`2026-12-21`) in `--font-mono` `--c-muted` + delta badge (`↑ +100%` in `--c-up` on `--c-up-soft`, or `↓ -30%` in `--c-down` on `--c-down-soft`).
    - Main column: Entry title link (`--fs-lg`, `600`, `--c-ink` hover `--c-accent`), one-line summary (`--c-muted`), and compact metadata line (`Vendor · Model · Effective 2027-01-01 · Verified 2026-12-21`).
- **Status / Metadata Badges:**
  - Square `0px` corners, `--font-mono`, `600–700`, `--fs-xs`, `padding: 0.15rem var(--sp-2)`, `line-height: 1.4`:
    - Active/Selected: `--c-accent` fill + `--c-on-accent` text (e.g., `Selected` / `已選擇`).
    - Price Increase: `--c-up-soft` fill + `--c-up` text + `1px solid currentColor` or flat tint.
    - Price Decrease: `--c-down-soft` fill + `--c-down` text.
    - Neutral / License (`CC BY 4.0`, `/data/v1/`): `--c-surface-subtle` fill + `--c-ink` text + `1px solid var(--c-line)`.

### 4.6 Coffee Tier Grid & Sticky Checkout Bar (`/coffee/`)
- **Locked visual benchmark — preserve intact:**
  - 2-column split hero (display H1 left, subhead + Monthly/Annual segmented control right).
  - Roast-curve SVG chart with 3-column roastbar legend (fix mobile middot orphan wrap in Step 2).
  - 3-column hairline-divided `.tiers` grid (`01`, `02`, `03`), hand-drawn SVG cups with `feTurbulence` rough filter and CSS-only liquid fill + steam animation (`prefers-reduced-motion: reduce` respected).
  - Selected tier elevates to `--c-surface` (`#fff`) with `inset 0 3px 0 var(--c-accent)` top bar and `Selected` badge.
  - Annual mode reveals the dashed `--c-warm` 10-cup + 2-gift-cup Coffee Pass panel.
  - Sticky bottom summary bar (`.sum`) with `1px solid var(--c-line-strong)` top rule holds the **sole** checkout CTA (`Continue to checkout` / `前往結帳`). Legal links (`legalnote`) remain immediately above `.sum`.

### 4.7 Site Footer (`footer.site`)
- Single clean hairline band (`border-top: 1px solid var(--c-line)`), `--c-bg` ground (never dark), `padding: var(--sp-5) 0`.
- Left-aligned within `.wrap` (`1240px`), matching header and main left axis.
- Horizontal flex list (`gap: var(--sp-2) var(--sp-5)`) in `--fs-sm` `--c-muted`: legal links (`Terms`, `Privacy`, `Refund`), data license (`Data: CC BY 4.0`), `Source on GitHub`, and `Markdown version` (subtle mono indicator so AI/developer visitors spot the `.md` twin immediately).

---

## 5. Layout Principles

### 5.1 Unified Axis & Container System (Fixes Baseline Misalignment)
The baseline desktop audit revealed that `main.prose` (`max-width: 60rem` centered inside a `1240px` header/footer `.wrap`) shifted all non-coffee content ~140px rightward off the header/footer left margin.
- **Rule:** **Every page shares a single outer `.wrap` container (`max-width: 1240px`, `margin: 0 auto`, horizontal padding `var(--sp-5)` = `24px` desktop / `var(--sp-4)` = `16px` mobile).**
- **Never center a narrower `<main>` independently of `.wrap`.** Instead:
  - **Wide / Data Layouts (`/`, `/radar/`, `/calculator/`, `/coffee/`, `/changes/`):** Content spans the full `1240px` `.wrap` grid.
  - **Reading / Prose Layouts (`/about/`, `/roles/*`, `/changes/<id>/`, legal pages):** Keep the same `.wrap` left axis, and constrain long-form text elements (`p`, `ul`, `ol`, `blockquote`) inside to a readable measure (`max-width: 68ch` for English / `40em` for Traditional Chinese) aligned to the left grid edge (or flanked by a right-hand metadata rail on desktop `>= 1024px`).

### 5.2 Spacing Scale (`4px` / `8px` Base)
Preserves `src/styles/tokens.css`:
- `--sp-1`: `0.25rem` (`4px`) — micro gaps, inline badge padding, icon-to-label gap
- `--sp-2`: `0.5rem` (`8px`) — table cell vertical padding, tight stack gaps, button-to-button gap
- `--sp-3`: `0.75rem` (`12px`) — table cell horizontal padding, compact callout padding, control internal vertical padding
- `--sp-4`: `1rem` (`16px`) — mobile page gutter, standard paragraph/list spacing, card horizontal inset
- `--sp-5`: `1.5rem` (`24px`) — desktop page gutter, section sub-gaps, card vertical padding
- `--sp-6`: `2rem` (`32px`) — major section separation, hero vertical padding
- `--sp-7`: `3rem` (`48px`) — page bottom breathing room, major split-grid column gutter (`gap: var(--sp-4) var(--sp-7)`)

### 5.3 Page Composition Blueprints
- **Home (`/`):** Compact hero band (mono kicker + statement H1 + 1-sentence tagline + live snapshot stat strip: tracked models, tracked plans, latest verification date, data license `CC BY 4.0`) → hairline-ruled 3- or 4-column index grid (`01 Radar`, `02 Changes`, `03 Calculator`, `04 Coffee & Data`) → latest change preview row.
- **Radar (`/radar/`):** Full `1240px` wide layout → Page H1 + concise subtitle + quick jump anchors (`API prices`, `Consumer plans`, `JSON /data/v1/`) → full-width hairline data tables with sticky headers and clean vendor groupings.
- **Changes (`/changes/`):** Page H1 + Atom feed badge link inline at right → chronological hairline-ruled ledger rows with date, price delta badge, title, summary, and effective date.
- **Calculator (`/calculator/`):** Full `1240px` wide layout → Page H1 + intro → compact control deck (presets + 3-up numeric inputs/slider + collapsible or 2/3-col model grid) → prominent results table + versus-plan delta ledger → static presets reference table cleanly styled below.
- **Coffee (`/coffee/`):** Keep current `wide` Roaster Lab layout unchanged (only minor mobile polish on roastbar wrapping and shared header compactness).

---

## 6. Depth & Elevation

Harborclaw uses **flat, tonal elevation** — zero drop shadows (`box-shadow` is NEVER used for ambient elevation; the only permitted `box-shadow` is the crisp `inset 0 3px 0 var(--c-accent)` selection bar on `/coffee/`).

| Elevation Level | Visual Treatment | Use Cases |
| --- | --- | --- |
| **Level 0 — Ground** | `--c-bg` (`#faf9f6`), flat | Page canvas, site header, site footer, prose reading areas |
| **Level 1 — Hairline Partition** | `--c-bg` + `1px solid var(--c-line)` dividers | Section boundaries, changelog rows, index grid cells, idle tier columns |
| **Level 2 — Raised Sheet** | `--c-surface` (`#ffffff`) + `1px solid var(--c-line)` (or `inset 0 3px 0 var(--c-accent)` when active) | Data tables, selected tier card, form inputs, secondary buttons, calculator control panels |
| **Level 3 — Warm Emphasis Band** | `--c-warm` (`#f6ecd9`) + `3–4px solid var(--c-accent)` left border (or `1px dashed var(--c-roast-2)`) | Verbatim disclaimer banner, legal draft callout, calculator price-only notice, table column headers, Coffee Pass card |
| **Level 4 — Sticky / Floating Chrome** | `--c-surface` (`#ffffff`) + `1px solid var(--c-line-strong)` top/bottom border, `z-index: 5` | `/coffee/` sticky checkout bar (`.sum`), sticky desktop `thead` on long radar tables |

---

## 7. Do's and Don'ts

### Visual & Engineering Do's
- **Do** align `header.site`, `<main>`, and `footer.site` to the same `1240px` `.wrap` left axis on every page.
- **Do** keep `border-radius: 0`, `1px` hairlines, and flat tonal elevation across all UI surfaces.
- **Do** use `font-variant-numeric: tabular-nums` and right-alignment on all numeric price/cost columns.
- **Do** pair every semantic color cue (`--c-up`, `--c-down`) with an explicit symbol (`↑`/`↓`, `+`/`-`) or text label for color-blind accessibility.
- **Do** scope table header styles to `thead th` (never bare `th`) so `tbody th[scope="row"]` stays legible sentence-case data.
- **Do** respect `@media (prefers-reduced-motion: reduce)` on every CSS transition or SVG animation.
- **Do** verify every UI PR with desktop (`1440x900`) and mobile (`390x844`) screenshots in both `en` and `zh-tw`, plus `npm run ci` (`validate:data`, `build`, `check:perf`, `test`) and zero axe-core violations.

### Visual & Engineering Don'ts
- **Don't clone any reference brand:** Borrow layout mechanics (hairline drafting rules, ruled editorial rows, mono index labels) only. Never copy Anthropic's oat pills, collage art, or dark footer bands; never copy Tailwind's neon sky/pink/fuchsia accents, cool greys, hatched gutters, or ghost class captions.
- **Don't use paid or CDN-hosted fonts:** Never introduce proprietary fonts or external `<link>` font CDNs. Keep zero third-party JS/CSS/cookies/storage (`tests/legal.test.ts` and `scripts/check-perf.ts` enforce this).
- **Don't add dark mode, glassmorphism, drop shadows, or SaaS gradient blobs:** Harborclaw is strictly light-only Roaster Lab paper.
- **Don't italicize Traditional Chinese (`zh-tw`):** Always render CJK emphasis in upright `600` weight sans.
- **Don't inflate JS bundles:** Keep `/coffee/` and content pages at `0 B` JS (CSS `:has()` / `<details>` for simple interactions), non-calculator pages `<= 15 KB` (target `0 B`), and `/calculator/` `<= 10 KB`.

### Harborclaw Governance, Polar AUP & L2 Guardrails (UI-Relevant)
- **Polar AUP Copy & UI Guardrails (Strict):** On `/coffee/` and across all UI copy, **NEVER** use donation/tipping/sponsorship terminology (`donate`, `tip`, `support me`, `buy me a coffee` as a donation pitch, `sponsor`, `贊助`, `打賞`, `抖內`). `/coffee/` sells clearly defined digital deliverables (Pro template repo access, monthly reports, role cards, commercial license key, workflow JSON) — every cup states exactly what is inside. **Approved line (Lman, 2026-12-23, version A):** "One coffee a month. Something useful back." / 「每月一杯咖啡，換一包能直接用的東西。」 It is allowed because the coffee is a price and files come back; the banned words above stay banned, and every use must sit next to what is delivered. Buttons state price and period, the page states auto-renewal, cancelling and the 14-day refund before the cups, and the public file list on `/coffee/` names only files that are already uploaded. Keep the Roaster tier strictly email-only (`mailto:hello@harborclaw.ai`) with no logo wall and no checkout link.
- **Locked Coffee Prices & Single Checkout Bar:** Never alter tier IDs (`drip`, `americano`, `pourover`), prices (`US$3/30`, `US$5/50`, `US$10/100`), or the single sticky checkout bar invariant tested in `tests/coffee.test.ts`.
- **Verbatim Disclaimer:** Never edit, hide, or shorten the text in `src/i18n/disclaimer.ts` without Lman's explicit approval, and keep `class="disclaimer"` present on every page.
- **L2 Owner-Only Boundaries (Off-Limits to UI PRs):** Never modify `.github/workflows`, `SITE_INDEXABLE`, `SITE_URL` / domains / Workers routes, Polar live checkout wiring, pricing figures in `data/`, legal page content (`/terms/`, `/privacy/`, `/refund/`), or `enabledLocales` (strictly `en` and `zh-tw`).

---

## 8. Responsive Behavior

### Breakpoints
| Name | Range | Container & Gutter | Key Layout & Component Behavior |
| --- | --- | --- | --- |
| **Desktop Wide** | `>= 1200px` (tested at `1440x900`) | `1240px` `.wrap`, `24px` (`--sp-5`) gutter | Single-row top header (brand + nav + lang right); 3-column `/coffee/` grid; 3–4 column home index grid; full 7-column `/radar/` tables without horizontal scroll; 3-column calculator input bar |
| **Laptop / Tablet Landscape** | `900px – 1199px` | `100%`, `24px` gutter | `/coffee/` hero & 3-column `.tiers` remain horizontal (`@media (min-width: 900px)`); home index grid drops from 4 to 2 columns; radar tables stay full-width with tighter cell padding (`var(--sp-2)`) |
| **Tablet Portrait** | `640px – 899px` | `100%`, `20px` gutter | `/coffee/` stacks hero and tiers to 1 column; header nav stays horizontal with compact gap (`var(--sp-3)`) and lang inline right; calculator inputs stack to 2-up or 1-up |
| **Mobile** | `< 640px` (tested at `390x844`) | `100%`, `16px` (`--sp-4`) gutter | Compact 2-row header (Row 1: `HARBORCLAW` left + `EN / 繁中` right; Row 2: horizontally scrollable or tidy wrapped `nav.main` with `44px` tap targets); tighter disclaimer padding; single-column cards; zero page-level horizontal overflow (`documentElement.scrollWidth === innerWidth`) |

### Touch Targets & Accessibility
- All interactive controls (`nav.main a`, `nav.lang a`, `.cta`, `.seg label`, `.calc-presets button`, checkboxes) MUST provide at least `40–44px` touch target height on mobile (`< 640px`) or generous padding with `>= 8px` spacing between adjacent targets.
- Keyboard focus rings (`3px solid #0b57d0`) MUST remain visible and unclipped inside `overflow-x: auto` containers (`padding: 2px` or `outline-offset: -3px` inside scrollable regions).

### Mobile Table Strategy (Fixing Baseline Overflow & 5,500px Scroll)
The baseline mobile audit showed `/en/radar/` (`scrollW=524/342`) and `/zh-tw/radar/` (`scrollW=457/342`, `5,504px` tall) clipping columns off-screen while squeezing `每百萬輸入 token` into 5 vertical lines, and `/en/calculator/` (`scrollW=783/342`) clipping the table caption.
1. **Horizontal-Scroll Ledger Tables (Default for multi-column comparisons like `/calculator/` static presets and wide `/radar/` tables):**
   - Give `.tblwrap` a visible scroll affordance: pure-CSS background scroll shadows (radial edge gradient attachment `local, local, scroll, scroll`) + a subtle mono caption hint on `< 640px` (`Scroll horizontally →` / `左右滑動檢視完整欄位`).
   - Set minimum column widths (`min-width`) and `white-space: nowrap` on `Price`, `Verified`, `Source`, and short `Unit` cells so CJK text (`每百萬輸入 token`, `來源`, `每月`) NEVER collapses into 1-character vertical stacks.
   - Move table `<caption>` outside or clamp it to `max-width: calc(100vw - 2 * var(--sp-4))` with `position: sticky; left: 0` so captions never get cut off mid-word when the table scrolls.
2. **Stacked Ledger Cards (Recommended Step 2 upgrade for `/radar/` `< 640px`):**
   - On `< 640px`, optionally render `/radar/` rows as compact hairline-bordered ledger entries (`Vendor + Model` top-left, bold tabular `Price / Unit` top-right, `Tier/Condition` muted line 2, `Verified · Source ↗` mono footer line 3) using pure CSS (`display: grid` on `tr` + `data-label` attributes or semantic markup) — reducing mobile page height by ~45% and eliminating horizontal scrolling completely on `/radar/`!

### CJK Line-Wrapping Rules on Mobile
- Keep compound labels like `Medium roast · Americano` together using non-breaking space (`&nbsp;`) or `flex` row wrapping with `gap` rather than letting a bare middot (`·`) wrap onto the start of line 2 (fixing the baseline bug seen in `en-coffee-mobile.png`).
- Apply `overflow-wrap: anywhere` ONLY on raw URLs or long hyphenated model IDs, never on CJK column headers or short buttons.

---

## 9. Agent Prompt Guide

### Quick Token Reference (Copy-Paste Ready)
```css
/* Core Harborclaw Roaster Lab Palette */
Canvas:         #faf9f6  (--c-bg)
Surface:        #ffffff  (--c-surface)
Subtle Hover:   #f3f1eb  (--c-surface-subtle)
Warm Band:      #f6ecd9  (--c-warm)
Primary Ink:    #1b1b1b  (--c-ink / --c-line-strong)
Muted Ink:      #5b5b57  (--c-muted)
Hairline:       #d9d6cf  (--c-line)
Primary Accent: #b0401a  (--c-accent)
Accent Hover:   #8f3314  (--c-accent-hover)
On Accent:      #ffffff  (--c-on-accent)
Focus Ring:     #0b57d0  (--c-focus)
Price Down:     #1f6b45  (--c-down)   on #e8f3ec (--c-down-soft)
Price Up:       #9e2a2b  (--c-up)     on #faeaea (--c-up-soft)
Roast Scale:    #d9a54f  (--c-roast-1) -> #9c592a (--c-roast-2) -> #4a2a1a (--c-roast-3)

/* Geometry & Layout */
Radius:         0px (--radius: 0)
Border Width:   1px (--bw: 1px)
Shadows:        none (tonal surfaces + 1px hairlines only)
Max Width:      1240px (--page-max) — shared left axis across header, main, footer
Typography:     System Sans / SIL OFL Inter + PingFang TC / Noto Sans TC (SIL OFL 1.1)
                System Mono / SIL OFL IBM Plex Mono (uppercase kickers, dates, tabular prices)
                System Serif / SIL OFL Source Serif 4 (EN italic taglines ONLY; upright 600 sans for zh-TW)
```

### Ready-to-Use Agent Prompts

**Prompt 1 — Site Chrome & Layout Alignment (`Header.astro`, `Base.astro`, `styles.css`):**
> Refactor `harborclaw.ai`'s global header, main container, and footer strictly following `DESIGN.md`. Align header, main, and footer to the same `1240px` `.wrap` left axis (`main.prose` must NOT center at `60rem`; constrain prose paragraphs inside `.wrap` to `68ch` left-aligned). Collapse the header onto a single desktop row (`HARBORCLAW` left, `nav.main` without default underlines + `2px` `--c-accent` bottom bar on `aria-current="page"`, `nav.lang` inline right) and a compact 2-row mobile bar so the verbatim `.disclaimer` stays visible without consuming >30% of the `390x844` viewport. Keep light-only `#faf9f6` ground, `0px` radius, `0 B` JS, and verify `en` + `zh-tw` at `1440x900` and `390x844` with zero axe violations.

**Prompt 2 — Radar & Calculator Data Tables (`styles.css`, `[...slug].astro`, `Calculator.astro`):**
> Upgrade `/radar/` and `/calculator/` tables per `DESIGN.md` Sections 4.3, 4.4, and 8. Switch both pages to `wide={true}` (`1240px`). Scope warm uppercase header styles strictly to `thead th` (fix `tbody th[scope="row"]` rendering as uppercase tan headers on `/calculator/`). Set `accent-color: var(--c-accent)` on calculator checkboxes and range sliders. Apply `tabular-nums`, right-aligned monospace to price/cost columns, and `white-space: nowrap` to dates (`2026-12-21`) and short CJK cells (`來源`, `每月`, `月繳`) so `zh-tw` never wraps `來/源` vertically. Add mobile scroll affordance + sticky caption clamping (or stacked mobile ledger cards on `/radar/` `< 640px`). Preserve all data values, tests, and the `<= 10 KB` calculator JS budget.

**Prompt 3 — Editorial Home & Changes Ledger (`static.ts`, `pages.ts`, `styles.css`):**
> Elevate `/en/`, `/zh-tw/`, `/en/changes/`, and `/zh-tw/changes/` using `DESIGN.md`'s Roaster Lab drafting-sheet pattern: a crisp hairline-ruled 3-to-4-column numbered index grid (`01`–`04`) on Home with live counts derived from `data/*.json` (without altering pricing values), and hairline-ruled changelog rows on `/changes/` with ISO mono dates, semantic price-delta badges (`--c-up`/`--c-down` paired with `↑`/`↓`), and an inline Atom feed link. Keep zero JS, preserve `.md` twin parity, verify OpenCC Traditional Chinese tests pass, and keep all L2/Polar boundaries untouched.

---

## References & Attribution

This design system was authored specifically for `harborclaw.ai` (building on its existing Roaster Lab token set in `src/styles/tokens.css`), using the 9-section Google Stitch `DESIGN.md` structure and drawing structural inspiration from two MIT-licensed third-party analyses in [`VoltAgent/awesome-design-md`](https://github.com/VoltAgent/awesome-design-md) (MIT License; previews at `getdesign.md`):

1. **Anthropic (`design-md/anthropic/DESIGN.md` — `https://getdesign.md/anthropic/design-md`)**
   - *Why it fits `harborclaw.ai`:* Models calm, research-journal editorial credibility on warm ivory paper where hierarchy comes from typography, tonal paper steps, and hairline-ruled release/spec rows (`release-row`, `spec-row`, `section-count-bar`) rather than drop shadows or promotional chrome.
   - *Borrowed:* Warm-paper tonal surface ladder with zero drop shadows; hairline-ruled chronological release/changelog row rhythm; quiet uppercase monospace count/index bars.
   - *Intentionally rejected:* Proprietary fonts (`Anthropic Sans`, `Anthropic Serif`, `Anthropic Mono`), oat-colored pill nav controls (`28px` `rounded-full`), rounded `12px–16px` cards, collage artwork, and dark `#141413` footer/section polarity flips.

2. **Tailwind CSS (`design-md/tailwindcss/DESIGN.md` — `https://getdesign.md/tailwindcss/design-md`)**
   - *Why it fits `harborclaw.ai`:* Models a developer-focused "drafting sheet" where structural 1px rules expose the construction of the page, enforce strict left-axis alignment, frame dense technical data cleanly, and pair open-licensed sans + monospace (`Inter` + `IBM Plex Mono`, both SIL OFL 1.1) for effortless technical scanning.
   - *Borrowed:* Strict single-axis hairline grid construction across header/main/footer; numbered monospace section indexes (`01 / ...`); disciplined whitespace keeping prose compact while letting data surfaces span the full grid; open-licensed `Inter` + `IBM Plex Mono` pairing principles.
   - *Intentionally rejected:* Pure cool-white + blue-grey neutral ramp (`#030712`, `#f2f2f3`), neon sky/pink/fuchsia accents (`#00a6f4`, `#f6339a`, `#e12afb`), diagonal hatched gutters, ghost utility-class captions, rounded pill CTAs, and dark code-window stages.

*Attribution note: Both reference files are MIT-licensed third-party analyses from `VoltAgent/awesome-design-md` (`analyzedBy: getdesign.md`) and are not affiliated with Anthropic or Tailwind Labs. Harborclaw's visual identity (warm alabaster `#faf9f6`, terracotta `#b0401a`, roast-curve scale, zero-radius geometry, hand-drawn SVG cups) is original to `harborclaw.ai`.*
