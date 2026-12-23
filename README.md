# harborclaw

Lman Chu's personal experiment site (harborclaw.ai). Separate from IrisGo. AI agents run it; the humans' interventions are published.

- Static site: Astro 7, `output: 'static'`, **no adapter**. Deployed later to Cloudflare Workers Static Assets (not Pages).
- Data lives as JSON in this repo (`data/`), validated against JSON Schemas (`data/schema/`). No database.
- Data license: **CC BY 4.0** (`/data/v1/*.json`). Code: see `docs/licenses.md` for dependencies.
- Licenses today: site content is All rights reserved; the data under `/data/v1/` is CC BY 4.0; no license is granted for the code (`UNLICENSED`).
- Locales built today: `en`, `zh-tw` (`enabledLocales` in `src/config/site.ts`). `zh-cn`, `ja`, `th` produce no pages and never appear in hreflang or sitemaps.

## Run locally

```sh
npm ci
npm run dev                 # http://localhost:4321/  (the root redirect only exists in a production build)
npm run build               # -> dist/ (HTML, .md twins, OG PNGs, sitemaps, llms.txt, _redirects, _headers)
npm run validate:data       # JSON Schema validation of data/*.json
npm run check:perf          # no third-party JS; own JS <= 15 KB off the calculator page
npm test                    # unit + build-output tests (run `npm run build` first)
npm run ci                  # all of the above, in CI order
```

Useful environment variables (all optional):

| Variable | Default | Meaning |
| --- | --- | --- |
| `SITE_INDEXABLE` | `false` | When `false`, every page has `<meta name="robots" content="noindex">` and the build emits `X-Robots-Tag: noindex` in `_headers`. |
| `SITE_URL` | `https://harborclaw.ai` | Origin used for canonical, hreflang, sitemaps, OG URLs. |

Cloudflare Workers Static Assets supports both `_redirects` and `_headers` (checked against the Cloudflare docs on 2026-12-21). `/` returns a real 301 to `/en/` through `_redirects`. There is no IP or `Accept-Language` redirect.

## L1 / L2

- **L1**: agents may do it on their own, through a branch and a PR (`scripts/open-pr.ts`). Data updates, copy fixes, new pages, tests, dependency bumps.
- **L2: Lman only.** Agents prepare, never do:
  - flipping `SITE_INDEXABLE` to `true` (making the site indexable),
  - switching domains (`SITE_URL`, DNS, Workers routes),
  - switching Polar to live mode,
  - repo secrets, branch protection, GitHub Apps.

## LLM work never runs in GitHub Actions

Actions runs only deterministic jobs and holds no LLM key (there is none anywhere). LLM extraction runs locally through Orca on existing CLI logins.

```
GitHub Actions (deterministic)                 Local, via Orca (LLM)
------------------------------                 -------------------------------------
ci.yml            build + data schema          extract(snapshot) -> JSON  (adapters)
                  + OpenCC + tests               cli:claude   claude -p, no tools
radar-snapshot    daily: fetch, hash, parse      cli:codex    codex exec, read-only
                  Claude data-plan attrs,        cli:gemini   gemini -p, tools denied
                  artifact, 1 radar-change       http:openai-compatible  (dormant)
                  issue on hash change         -> deterministic code validates against the
fetch-probe       manual: US runner sees          schema, writes files, opens the PR
                  which currency ChatGPT /
                  Google show
```

Rules for every LLM call that reads web content (page content is untrusted): no tools, no MCP servers, an empty temp directory as cwd, the page on stdin, JSON-only output validated against a schema. The model returns JSON; only deterministic code writes files or runs git. Per-task extractor: `config/models.yaml`.

### Radar pipeline

- `scripts/fetch/run.ts`: fetch each source once, UA `harborclaw-radar/0.1 (+https://harborclaw.ai/about)`, `robots.txt` checked before every fetch (an unreadable robots.txt means no fetch), `ETag` / `If-Modified-Since`. Raw snapshots go to `.snapshots/` (gitignored) or a workflow artifact. Only hashes (`radar/snapshot-hashes.json`) and parsed fields (`radar/extracted/`) are committed.
- HTML marketing pages are hashed on their price lines only, so nav and A/B copy churn does not raise false changes.
- `grok.com/plans` returns a Cloudflare challenge. It is marked manual and is never fetched, never bypassed.
- OpenRouter and LiteLLM are cross-check sources only. OpenRouter data is not republished.
- Eval: `npm run eval:extract -- --candidate cli:claude:claude-haiku-5-5` scores an extractor against `eval/golden/pricing-2026-12.json`. Results: `eval/results/`. `npm run verify:golden` re-checks every golden quote against fresh snapshots. Golden entries marked `snapshot_variant: "us"` (ChatGPT Go and Plus, geo-localized) are checked against `.snapshots/us/`, which comes from the `fetch-probe` artifact (US runner); the evidence run is recorded in the entry.

### Agent PRs and `human_interventions`

`scripts/open-pr.ts` is the only way an agent run lands changes. It creates a branch, makes commits that carry an `Agent-Run: <id>` trailer, pushes, and opens a PR with the label `agent`.

In the weekly report, `human_interventions` counts **merged PRs or commits on `main` that carry neither the `Agent-Run:` trailer nor the `agent` label**. It does not count Lman's merge click on an agent PR. The generator (`npm run report:weekly`) implements the git half of this rule (first-parent commits on `main` without the trailer, excluding merges of branches whose commits carry it). The label half needs GitHub data and is not wired yet; the report says so in `intervention_notes`. `npm run report:weekly` exits non-zero and writes no file when the count is missing (no git history for `main`), because the report opens with that number.

`npm run radar:apply -- --snapshots <dir>` turns a snapshot download into reviewed data changes (exit 0 changes, 3 none, 4 a human must look). Ops agents follow `docs/agent-sop.md`.

## Coffee page

`/en/coffee/` and `/zh-tw/coffee/` are ported from `design/coffee-mockups/final/` (roaster lab base, hand-drawn cups). Zero JS: radios and `:has()` do the cup selection and the monthly/annual toggle; the sticky bottom bar holds the only checkout action. Prices and tier ids live in `data/coffee.json` (annual = the 10-cup Coffee Pass = 10 x monthly); the page and, later, the Polar product mapping both read it. Checkout links are placeholders (`#checkout-<tier>-<monthly|annual>`). Design tokens are in `src/styles/tokens.css` and apply site-wide.

Accessibility check (axe-core and playwright-core are installed outside the repo, see the header of `scripts/a11y-check.mjs`): `node scripts/a11y-check.mjs http://localhost:4321 /en/coffee/ /zh-tw/coffee/`.

## Weekly report

`reports/schema/weekly.schema.json` is the contract for Orpheus. `npm run report:weekly [-- --week-ending YYYY-MM-DD]` writes `reports/weekly/<date>.json` and `.md` (week ends on a Taipei Sunday). A metric with no data source is `null`, never `0`. URL locale `zh-tw` maps to report key `zh-Hant`, `zh-cn` to `zh-Hans`. `coffee.radar_runway_days = floor(amount_usd / api_cost_usd_per_day)` only when `amount_usd` is a number and the cost is greater than 0.

## Layout

```
src/config/site.ts     locales, SITE_INDEXABLE, SITE_URL
src/content/static.ts  page copy (en, zh-tw); role pages (only once a card has real content) and legal pages
src/lib/pages.ts       page registry: hreflang, sitemaps, md twins, OG, llms.txt all read from it
src/pages/             one catch-all route + endpoints (.md twins, OG PNG, sitemaps, feed, /data/v1)
data/                  seed data (CC BY 4.0) + schema/
radar/                 snapshot hashes and deterministic extractions
scripts/fetch/         fetch, robots, probe, Claude data-plan parser
src/lib/extract/       extractor interface + CLI adapters
eval/                  golden set, scorer, runner, results
reports/               weekly schema + generated reports
integrations/          writes _redirects and _headers at build time
```

When you add CJK text to `src/` or `data/`, regenerate the OG font subset (SIL OFL 1.1, source: github.com/notofonts/noto-cjk): `node scripts/subset-font.mjs --locale zh-tw --source /path/to/NotoSansCJKtc-Bold.otf`. Japanese uses its own face: `node scripts/subset-font.mjs --locale ja --source /path/to/NotoSansCJKjp-Bold.otf`.

## Preview deploy

Pushes to `main` deploy the static build to a workers.dev URL via `.github/workflows/deploy-preview.yml` (skips until Cloudflare credentials exist). No custom domain; the site stays `noindex`. Setup and the minimal token permission: [docs/deploy.md](docs/deploy.md).
