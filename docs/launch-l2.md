# L2 launch checklist (steps 3 to 6, Lman only)

PR C prepared the production deploy. **Nothing here is live:** no domain is bound, no secret or variable exists, the production Worker has never deployed, `SITE_INDEXABLE` is false. Every step below needs your own hands (GitHub settings, Cloudflare dashboard, Polar). The agent does none of them.

Platform claims carry a source URL. `[unverified]` means the docs do not say it and nobody has run it yet.

## What was prepared

| File | What it is |
| --- | --- |
| `wrangler.prod.jsonc` | Worker `harborclaw` (the preview is `harborclaw-preview`), `workers_dev: false`, same static assets build, **no `routes`** |
| `.github/workflows/deploy-prod.yml` | `workflow_dispatch` only. Job runs only on `main`, only when repo variable `PROD_DEPLOY_ENABLED` is `true`, inside GitHub Environment `production`, with the environment secret `CLOUDFLARE_API_TOKEN_PROD`. Builds with `SITE_INDEXABLE=false` and keeps the noindex guard. Actions are pinned by SHA like the other workflows |

Four locks, so a deploy needs all of them: you click Run workflow, the variable is `true`, the Environment reviewer (you) approves, and the prod token exists.

## Step 3: GitHub side (Settings of `harborclaw/harborclaw`)

1. Settings > Environments > New environment, name exactly `production`. Add **Required reviewers: lmanchu**. Optionally restrict deployment branches to `main`. Source: [GitHub, Managing environments](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment).
2. In that environment add the **secret** `CLOUDFLARE_API_TOKEN_PROD` (the production token from step 4). Use a different token from the preview one (`CLOUDFLARE_API_TOKEN`, repo level), so the preview pipeline can never touch production credentials. An environment secret is only handed to jobs that reference the environment and pass its reviewers ([same page](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)).
3. Add the **repository variable** `PROD_DEPLOY_ENABLED` = `true` only when you want deploys possible, and set it back to anything else (or delete it) to switch deploys off. Set it at repository level, not inside the environment: the job's `if` is evaluated before the job enters its environment, so an environment-scoped variable may not be visible there `[unverified]`.
4. `CLOUDFLARE_ACCOUNT_ID` stays as it is for the preview (repo variable or secret). The prod workflow reads the same one.

## Step 4: Cloudflare side

**Token.** Create a separate Account API token for production, scoped to the one account.

| Scope | Permission group | Level |
| --- | --- | --- |
| Account (this account only) | Workers Scripts | Edit |

Sources: [Workers custom domain API, "Accepted Permissions: Workers Scripts Read, Workers Scripts Write"](https://developers.cloudflare.com/api/resources/workers/subresources/domains/methods/update/), and the preview's table in `docs/deploy.md` for the plain deploy. If the first prod deploy fails naming another permission, add only that one. No Zone permission is documented for attaching a Custom Domain through the Worker API `[unverified until the first real run]`.

**Blast radius, read this.** The preview token (Account / Workers Scripts / Edit) is account-wide, not per Worker. It can deploy over *any* Worker in the account, including `harborclaw`, and over whatever is attached to it. The same holds for the new prod token, and for anyone who can edit `.github/workflows` or `wrangler*.jsonc` on `main`. That is why workflows, wrangler configs, `src/lib/launch-gate.ts`, the SITE_INDEXABLE and robots files and `data/coffee.json` are on the auto-merge denylist (`L2_DENYLIST` in `scripts/open-pr.ts`): an agent PR that touches them is never merged by the agent, you read it first. The production Environment reviewer adds a human gate on the prod secret, but it cannot stop the preview token from deploying over the prod Worker name by hand. Cloudflare does not document narrowing Workers Scripts permissions to a single script `[unverified]`.

**Custom domain.** Question: does `wrangler deploy` with no `routes` in the config keep a Custom Domain you added in the dashboard, or remove it?

- Cloudflare's docs do not answer this. The wrangler configuration page says only that the config file is "best practice ... the source of truth for configuring a Worker" ([Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)), and the Custom Domains page documents both ways to attach one, dashboard or `routes` with `custom_domain: true`, without saying what a later deploy does to a dashboard-made one ([Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)). Result: `[unverified]`. We did not test it, because that would mean binding a domain.
- **Recommendation: option (b), declarative.** Put the domain in the config in a small follow-up L2 PR that you review and merge yourself:

```jsonc
// wrangler.prod.jsonc, add:
"routes": [{ "pattern": "harborclaw.ai", "custom_domain": true }]
```

  Why: the deploy then states the intended end state every time, so there is nothing for it to remove, and the unverified question stops mattering. Extra token permissions beyond Workers Scripts Edit: **none documented** (see the token table; the API reference lists only Workers Scripts Read/Write). Option (a), dashboard-only (Workers & Pages > `harborclaw` > Settings > Domains & Routes > Add > Custom Domain, same Custom Domains page) with no routes in the config, is simpler but depends on the unverified behaviour above.
- Prerequisites from the same page: `harborclaw.ai` must be an active zone in this account; Cloudflare creates the DNS record and the certificate for you. If the apex already has a DNS record, expect a conflict and look at the dashboard message before changing anything `[unverified]`.
- `www.harborclaw.ai` is a different hostname and does not reach the Worker unless you add it too or add a redirect (same Custom Domains page).
- First real run: workflow `deploy-prod` > Run workflow on `main`, approve in the Environment prompt, then check `https://harborclaw.ai/en/` returns 200 with `x-robots-tag: noindex`.

**ea4.me to harborclaw.ai (301, path and query kept).** Create in the ea4.me zone: Rules > Redirect Rules > Create rule, type Single Redirects, wildcard pattern ([Create a Single Redirect in the dashboard](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/); wildcard numbering: every `*` is numbered, including the one in `http*`).

```
Request URL : http*://ea4.me/*
Target URL  : https://harborclaw.ai/${2}
Status code : 301
Preserve query string : on
```

If you prefer a custom filter expression instead, the equivalent is: `(http.host eq "ea4.me")` with a dynamic target `concat("https://harborclaw.ai", http.request.uri.path)`, status 301, "Preserve query string" on (same docs page, "Custom filter expression"). The docs say a proxied DNS record for the hostname may be needed for the rule to run (same page, you may be prompted to create one). Test after you save: `curl -sI 'https://ea4.me/en/coffee/?x=1'` must show `301` and `location: https://harborclaw.ai/en/coffee/?x=1`. How the bare `https://ea4.me/` (empty path) maps is `[unverified]`; check it too.

## Step 5: Polar

1. In Polar, create the six products (Drip, Americano, Pour Over, each monthly and annual) as they appear in `data/coffee.json`. Do not change the six prices.
2. Delivery uses Polar native benefits, nothing custom: all three plans get the **GitHub repository access** benefit for `harborclaw/harborclaw-pro`; Americano gets the monthly cost report and Pour Over gets the Workflow JSON as **File Downloads**, which the customer reads in the customer portal after purchase. The site, Terms, Privacy and Refund already say exactly this.
3. Create the six checkout links. Put them in `data/coffee.json` (`tiers[].checkout.monthly` / `.annual`) together with the six `polar_product_id` values (`monthly` and `annual` per tier). The launch gate fails the build when SITE_INDEXABLE is true and any link is not an `https` Polar checkout URL (`buy.polar.sh/...` or `polar.sh/checkout/...`) or any product id is null (`src/lib/launch-gate.ts`). The sandbox host is refused on purpose. Polar's docs do not print the live link host; if your first real link has another form, adjust `isPolarCheckoutUrl` and its test in the same PR.
4. Set the checkout success URL and the Customer Portal link in Polar to your own pages (success: the site's thank-you or coffee page; portal: the Polar customer portal link Polar gives you) and put the portal link where the Terms say customers fetch files, if you want it linked.
5. Submit the organization for Polar's review. Do not flip anything in step 6 before they approve.

That `data/coffee.json` PR is L2 (denylist): the agent can prepare it on request, you merge it.

## Step 6: after Polar approves (the flip)

One PR, yours to merge:

1. `.github/workflows/deploy-prod.yml`: set `SITE_INDEXABLE: 'true'` and delete the "Guard against noindex regressions" step. Leave `deploy-preview.yml` alone: the preview stays noindex.
2. Update `LEGAL_UPDATED` in `src/content/legal.ts` to the flip date (the Terms, Privacy and Refund pages show it).
3. Check `public/` and `src/pages/robots.txt.ts`: with `SITE_INDEXABLE=true` the generated `robots.txt` becomes the open file and the noindex header and meta disappear (`docs/deploy.md`, "Launch gate").
4. Run the workflow, approve, then verify on `https://harborclaw.ai`: 200, no `x-robots-tag: noindex`, no `noindex` meta, `robots.txt` open, `sitemap-index.xml` or the sitemap file reachable.
5. Submit the sitemap under your own accounts: [Google Search Console, submit a sitemap](https://support.google.com/webmasters/answer/7451001) and [Bing Webmaster Tools, submit sitemaps](https://www.bing.com/webmasters/help/Sitemaps-3b5cf6ed). The agent does not create or touch these accounts.
6. Optionally set `PROD_DEPLOY_ENABLED` back to something else after the deploy, so nothing can deploy until you decide.

## Rollback

Set `PROD_DEPLOY_ENABLED` off to stop further deploys. To take the site down, remove the Custom Domain in the dashboard (Workers & Pages > `harborclaw` > Settings > Domains & Routes) or delete the Worker `harborclaw`. Revoke the prod token to stop all production deploys.
