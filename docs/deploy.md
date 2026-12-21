# Preview deploy (Lman Lab, workers.dev only)

Workflow: `.github/workflows/deploy-preview.yml`. Config: `wrangler.jsonc`.

## What it does

- Runs on push to `main` and on `workflow_dispatch`. It deploys only when the ref is `refs/heads/main`. PRs never deploy.
- Builds with `SITE_INDEXABLE=false` (noindex meta and `X-Robots-Tag: noindex` via `_headers`). The job fails if either is missing from the build.
- Deploys the Astro `dist/` with Workers Static Assets, using the `wrangler` version pinned in `package.json` / `package-lock.json`.
- Cloudflare Web Analytics: the build gets `PUBLIC_CF_WA_TOKEN` from the repo Actions variable `CF_WEB_ANALYTICS_TOKEN` (`vars.`, not `secrets.`; the token is in the page source anyway). Empty or unset means no beacon. Lman sets the variable; nothing creates it.
- Result URL: `https://harborclaw-preview.<account-subdomain>.workers.dev/`.
- No Worker script (`main`). Cloudflare applies `_redirects` and `_headers` to static asset responses itself ([redirects](https://developers.cloudflare.com/workers/static-assets/redirects/), [headers](https://developers.cloudflare.com/workers/static-assets/headers/)).
- No `route`, `routes` or custom domain. Binding `harborclaw.ai` and flipping `SITE_INDEXABLE` are L2 decisions (Lman only). A test in `tests/deploy.test.ts` fails if either appears.
- If `CLOUDFLARE_API_TOKEN` or the account ID is missing, the job passes with a notice and does nothing else.

## What Lman has to set up (nothing here was created by the agent)

1. In the Lman Lab account, create an **Account API token** (Manage Account > Account API Tokens) with the permission below, scoped to the **Lman Lab account only**.
2. In the GitHub repo `harborclaw/harborclaw`, add:
   - secret `CLOUDFLARE_API_TOKEN` (the token)
   - variable `CLOUDFLARE_ACCOUNT_ID` (or a secret of the same name; the variable wins). It is an identifier, kept out of the repo files.
3. The account needs a workers.dev subdomain (Workers & Pages > "Your subdomain"). Cloudflare docs say the Worker `name` becomes the subdomain label ([workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)).
4. Run the workflow once via Actions > deploy-preview > Run workflow.

## Minimal API token permissions

Source: Cloudflare, [API token template URLs](https://developers.cloudflare.com/fundamentals/api/how-to/account-owned-token-template/) (checked 2026-12-21). Its "Workers scripts only" account-token template carries exactly one permission group:

| Scope | Permission group | Level |
| --- | --- | --- |
| Account: Lman Lab only | Workers Scripts | Edit |

That is the least privilege Cloudflare documents for deploying a Worker (static assets are uploaded through the same Workers Scripts API). Leave Zone resources empty: this deploy touches no zone, route or DNS.

Not needed, so do not add them: Workers Routes (Zone), Workers KV Storage, Workers R2 Storage, Workers Tail, Account Settings Read, User Details, User Memberships, any DNS permission. Cloudflare's own "Edit Cloudflare Workers" template ([GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)) bundles all of these; it works but is broader than this job needs. Because `CLOUDFLARE_ACCOUNT_ID` is set, wrangler does not need the Memberships/User read permissions to find the account.

If the first deploy fails with an authentication error naming a missing permission, add only that group and record it here. We have not run a real deploy yet, so the single-permission claim is from the docs, not from a test.

Production is a separate Worker (`wrangler.prod.jsonc`, `.github/workflows/deploy-prod.yml`): manual, gated, not live. Lman's steps are in `docs/launch-l2.md`.

## Rollback and cleanup

Deleting the Worker `harborclaw-preview` in the dashboard removes the preview. Revoking the token stops all deploys.

## Launch gate (L2)

`SITE_INDEXABLE` stays false on the preview. With it false, `robots.txt` allows ordinary crawlers (so they can read `noindex`) and disallows the AI training crawlers listed in `src/lib/seo.ts` (sources in `docs/legal-sources.md`); every response carries `X-Frame-Options: DENY`.

When Lman flips `SITE_INDEXABLE` to true, `robots.txt` becomes the fully open file, the `noindex` header and meta go away, and the build fails unless every coffee tier has an `https` Polar checkout URL (`data/coffee.json` `checkout`) and a non-null `polar_product_id` for both periods (`src/lib/launch-gate.ts`). Accepted hosts are `buy.polar.sh` and `polar.sh` checkout paths; the sandbox host is refused. Polar's docs do not print the host of a checkout link, so check the first real link against `isPolarCheckoutUrl` and adjust the function if Polar uses another form.
