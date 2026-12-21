# Licenses

Checked 2026-12-21 against `package.json` and the installed tree (`node scripts/license-report.mjs`).

## Verdict

- **No AGPL, GPL or SSPL package** in the installed tree (309 packages).
- **Flagged, weak copyleft (not GPL):**
  - `satori` and `@resvg/resvg-js` (OG images) are **MPL-2.0**. File-level copyleft: fine to use unmodified as build-time tools. We do not modify or redistribute them; the output is PNG files. Alternative if this ever matters: `@resvg/resvg-wasm` is also MPL-2.0, so there is no permissive drop-in. Hand-drawn SVG templates rendered by `sharp` would avoid satori, but sharp is LGPL (below).
  - `lightningcss` (pulled in by Astro/Vite) is **MPL-2.0**, build-time only.
  - `@img/sharp-libvips-*` and `@img/sharp-wasm32` (via Astro's image service) include **LGPL-3.0-or-later** libvips. Build-time only, dynamically separate binary, and we use no Astro image optimization, so nothing LGPL ships. If we want it gone: set `image.service` to Astro's passthrough service and install with `--omit=optional`.
- `opencc-js` is `MIT AND Apache-2.0` (dev only, CI zh-tw check).
- `wrangler` 4.176.0 (preview deploy only, pinned, dev dependency) is `MIT OR Apache-2.0`. Its transitive tree (workerd, miniflare, esbuild) adds no GPL/AGPL/SSPL and no new copyleft entries; license from `npm view wrangler license`, checked 2026-12-21.

## Non-npm assets

| Asset | License | Notes |
| --- | --- | --- |
| Noto Sans TC Bold (subset in `assets/fonts/`) | SIL OFL 1.1 | Source: github.com/notofonts/noto-cjk. License text: `assets/fonts/OFL.txt`. A subset is a modified version: it must not be sold alone, and the reserved font name rule applies if it is redistributed as a font. We only embed rendered glyphs in PNGs. |
| axe-core 4.14.1 (accessibility check) | MPL-2.0 | Not a dependency of this repo. Installed in a temp dir outside it and injected at test time by `scripts/a11y-check.mjs`. |
| playwright-core 1.66.1 | Apache-2.0 | Same: installed outside the repo for `scripts/a11y-check.mjs`. |
| Site data (`/data/v1/` only: `plans.json`, `api-pricing.json`, `changes.json`) | CC BY 4.0 | Prices are quoted facts from vendor pages, each with `source_url`. |
| LiteLLM `model_prices_and_context_window.json` | MIT | Cross-check only, not republished. |
| OpenRouter `/api/v1/models` | n/a | Cross-check only. Not republished. |

## Dependencies (generated)

## Direct dependencies

| Package | Version | License | Kind |
| --- | --- | --- | --- |
| @resvg/resvg-js | 2.6.2 | MPL-2.0 | runtime (build) |
| @types/node | 26.6.12 | MIT | dev / CI only |
| ajv | 8.20.0 | MIT | dev / CI only |
| ajv-formats | 3.0.1 | MIT | dev / CI only |
| astro | 7.5.2 | MIT | runtime (build) |
| marked | 18.4.2 | MIT | runtime (build) |
| opencc-js | 1.4.2 | MIT AND Apache-2.0 | dev / CI only |
| robots-parser | 3.1.2 | MIT | dev / CI only |
| satori | 0.67.1 | MPL-2.0 | runtime (build) |
| subset-font | 2.10.0 | BSD-3-Clause | dev / CI only |
| tsx | 4.23.16 | MIT | dev / CI only |
| typescript | 7.1.2 | Apache-2.0 | dev / CI only |
| vitest | 5.1.2 | MIT | dev / CI only |
| wrangler | 4.176.0 | MIT OR Apache-2.0 | dev / CI only |
| yaml | 2.9.1 | ISC | dev / CI only |

## All installed packages (309) by license

| License | Count |
| --- | --- |
| MIT | 252 |
| Apache-2.0 | 11 |
| BSD-2-Clause | 10 |
| ISC | 9 |
| BSD-3-Clause | 7 |
| MIT OR Apache-2.0 | 5 |
| MPL-2.0 | 5 |
| BlueOak-1.0.0 | 3 |
| CC0-1.0 | 2 |
| LGPL-3.0-or-later | 1 |
| Apache-2.0 AND LGPL-3.0-or-later AND MIT | 1 |
| Python-2.0 | 1 |
| MIT AND Apache-2.0 | 1 |
| 0BSD | 1 |

## GPL / AGPL / SSPL packages: 0


## Weak-copyleft or attribution licenses (7)

- @img/sharp-libvips-darwin-arm64@1.3.5: LGPL-3.0-or-later
- @img/sharp-wasm32@0.35.6: Apache-2.0 AND LGPL-3.0-or-later AND MIT
- @resvg/resvg-js@2.6.2: MPL-2.0 (direct)
- @resvg/resvg-js-darwin-arm64@2.6.2: MPL-2.0
- lightningcss@1.33.0: MPL-2.0
- lightningcss-darwin-arm64@1.33.0: MPL-2.0
- satori@0.67.1: MPL-2.0 (direct)

## Unknown license: 0

