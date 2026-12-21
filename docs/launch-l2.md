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

**Custom domain (option b, decided).** PR D adds `routes: [{ "pattern": "harborclaw.ai", "custom_domain": true }]` to `wrangler.prod.jsonc`. It is open and not merged: you merge it when you decide to bind the domain. Why (b): Cloudflare's docs do not say what `wrangler deploy` does to a Custom Domain added in the dashboard when the config has no `routes` ([Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) calls the config file "best practice ... the source of truth"; [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) is silent on it) `[unverified]`. With the domain in the config, every deploy states the end state, so the question does not matter. Extra token permissions beyond Workers Scripts Edit: none documented (the [Workers custom domain API](https://developers.cloudflare.com/api/resources/workers/subresources/domains/methods/update/) lists only Workers Scripts Read and Write) `[unverified until the first real deploy]`.

`harborclaw.ai` answers Cloudflare error 1000 today. [Cloudflare's error 1000 page](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1000/) says that error means a DNS record in the zone points to a prohibited IP, for example an A record pointing at a Cloudflare IP address. So the apex very likely has a leftover record. Cloudflare's own route-to-Custom-Domain migration steps start with "Delete the CNAME record for example.com" before adding the Custom Domain ([Custom Domains, migrate a route](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)). The docs show a CNAME in that example and do not say outright that an A or AAAA record blocks a Custom Domain `[unverified for A/AAAA]`. Since nothing is served from the apex today, delete whatever A, AAAA or CNAME record exists on the apex first.

Binding steps, in order:

1. Cloudflare dashboard > the `harborclaw.ai` zone > DNS > Records. Find every A, AAAA or CNAME record whose name is `harborclaw.ai` (the apex). Write down what each one is, then **delete them**. Leave `www`, MX, TXT and any other names alone.
2. Make sure steps 3 and 4 above are done (Environment `production`, secret `CLOUDFLARE_API_TOKEN_PROD`, variable `PROD_DEPLOY_ENABLED=true`, prod token).
3. Review and merge PR D (it only adds the `routes` line to `wrangler.prod.jsonc`).
4. GitHub > Actions > deploy-prod > Run workflow on `main`, then approve in the Environment prompt. `wrangler deploy` creates the Worker `harborclaw` and, because of the `routes` entry, the Custom Domain. Cloudflare creates the DNS record and the certificate for you ([Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)).
5. Check: Workers & Pages > `harborclaw` > Settings > Domains & Routes shows `harborclaw.ai`. Then `curl -sI https://harborclaw.ai/en/` returns 200 with `x-robots-tag: noindex`. A fresh certificate can take a short while `[unverified]`.
6. If the deploy fails because the apex still has a record, the error names it: delete that record and re-run the workflow.

`www.harborclaw.ai` is a different hostname and reaches the Worker only if you add it as a second Custom Domain or add a redirect rule ([Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)). Not part of this plan.

**ea4.me to harborclaw.ai (301, path and query kept).** In the ea4.me zone (it must be a zone in your Cloudflare account) go to Rules > Redirect Rules > Create rule > Single Redirect. Source for the field names: [Create a Single Redirect in the dashboard](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/) and [Single Redirects](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/).

Wildcard form (documented; use this one):

| Field | Value |
| --- | --- |
| Rule name | `ea4.me to harborclaw.ai` |
| Request URL (wildcard pattern) | `http*://ea4.me/*` |
| Target URL | `https://harborclaw.ai/${2}` |
| Status code | `301` |
| Preserve query string | on |

Every `*` is numbered, including the one in `http*`, so `${1}` is the scheme and `${2}` is everything after the first slash (same create-dashboard page).

Same rule as a custom filter expression, if you prefer that mode:

| Field | Value |
| --- | --- |
| Filter expression | `(http.host eq "ea4.me")` |
| Target URL (dynamic expression) | `concat("https://harborclaw.ai", http.request.uri.path)` |
| Status code | `301` |
| Preserve query string | on |

The expression-mode field names (`http.host`, `http.request.uri.path`, `concat`) are standard Rules language but the pages above only show the wildcard example, so treat this second table as `[unverified]` and prefer the first.

DNS: the redirect only fires when the request reaches Cloudflare, so the hostname needs a proxied DNS record. Cloudflare says: "You also need a proxied DNS record for the hostname you are redirecting from, so that Cloudflare can apply the redirect rule", for example a proxied A record `ea4.me` pointing to `192.0.2.0`, or a proxied AAAA record pointing to `100::` ([Custom Domains, redirect section](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)). The create-dashboard page adds that you may be prompted to create one when the rule matches a hostname. If ea4.me already has a proxied record (orange cloud), nothing to add.

Test after you save: `curl -sI 'https://ea4.me/en/coffee/?x=1'` must show `301` and `location: https://harborclaw.ai/en/coffee/?x=1`. How the bare `https://ea4.me/` maps (empty path) and whether the wildcard `*` matches an empty remainder are `[unverified]`; check both. The redirect lands on harborclaw.ai, so it only works end to end once the domain is bound.

## Step 5: Polar

1. In Polar, create the six products (Drip, Americano, Pour Over, each monthly and annual) as they appear in `data/coffee.json`. Do not change the six prices.
2. Delivery uses Polar native benefits, nothing custom: all three plans get the **GitHub repository access** benefit for `harborclaw/harborclaw-pro`; Americano gets the monthly cost report and Pour Over gets the Workflow JSON as **File Downloads**, which the customer reads in the customer portal after purchase. The site, Terms, Privacy and Refund already say exactly this.
3. Create the six checkout links. Put them in `data/coffee.json` (`tiers[].checkout.monthly` / `.annual`) together with the six `polar_product_id` values (`monthly` and `annual` per tier). The launch gate fails the build when SITE_INDEXABLE is true and any link is not an `https` Polar checkout URL (`buy.polar.sh/...` or `polar.sh/checkout/...`) or any product id is null (`src/lib/launch-gate.ts`). The sandbox host is refused on purpose. Polar's docs do not print the live link host; if your first real link has another form, adjust `isPolarCheckoutUrl` and its test in the same PR.
4. **Success URL: leave it empty for now.** There is no `/coffee/thanks/` page and harborclaw.ai does not serve yet, so a success URL would send buyers to nothing. Polar's docs: "Without it, the customer stays on Polar's confirmation page" ([Checkout Links](https://polar.sh/docs/features/checkout/links), [Checkout Sessions](https://polar.sh/docs/features/checkout/session)). What that page shows, from Polar's benefit docs: the **GitHub Repository Access** benefit appears there ("After paying, on the checkout confirmation page or in the Customer Portal, the customer: clicks Connect GitHub account..., clicks Request my invite, accepts the invitation from GitHub", [GitHub Repository Access](https://polar.sh/docs/features/benefits/github-access)), and the files of a **File Downloads** benefit are there too ("the customer finds the files on the checkout confirmation page and in the Customer Portal", [File Downloads](https://polar.sh/docs/features/benefits/file-downloads)). That matches what the Terms tell buyers. Whether the page also shows the order summary or a receipt is `[unverified]`: the docs above do not describe it. Can the Success URL be changed later? A checkout link is "a permanent URL" and Polar's CLI and MCP list an update operation for links (`polar checkout_links update <id>`, [Checkout Links](https://polar.sh/docs/features/checkout/links)), so the URL you share stays the same when you edit the link. Editing it in the dashboard: each checkout link's detail page has an editable Success URL field with a Save Link button, and saving it does not change the `buy.polar.sh/polar_cl_...` URL (checked in the Polar dashboard by CEO with Lman, 2026-12-21). If you set one later, the page must exist first and Polar's `{CHECKOUT_ID}` placeholder is available (`checkout_id={CHECKOUT_ID}`).
   For the Customer Portal link: Polar's docs describe the portal as the place customers manage subscriptions and access benefits ([Customer Portal](https://polar.sh/docs/features/customer-portal/introduction)); the link to give buyers is whatever Polar shows in your organization settings `[unverified: exact location]`.
5. Submit the organization for Polar's review. Do not flip anything in step 6 before they approve.

That `data/coffee.json` PR is L2 (denylist): the agent can prepare it on request, you merge it.

## Step 6: after Polar approves (the flip)

One PR, yours to merge:

1. `.github/workflows/deploy-prod.yml`: `SITE_INDEXABLE: 'true'`, and the noindex guard is replaced by the opposite guard (no noindex meta on real pages, no `x-robots-tag` in `_headers`, `robots.txt` open and pointing at the sitemap, sitemap index present, no `workers.dev` host). Done in the launch PR. `deploy-preview.yml` is untouched: the preview stays noindex.
2. `LEGAL_UPDATED` stays `2026-12-21` (Lman's decision for the launch PR: no legal text changes, so the date does not move).
3. Check `public/` and `src/pages/robots.txt.ts`: with `SITE_INDEXABLE=true` the generated `robots.txt` becomes the open file and the noindex header and meta disappear (`docs/deploy.md`, "Launch gate").
4. Run the workflow, approve, then verify on `https://harborclaw.ai`: 200, no `x-robots-tag: noindex`, no `noindex` meta, `robots.txt` open, `sitemap-index.xml` or the sitemap file reachable.
5. Submit the sitemap under your own accounts: [Google Search Console, submit a sitemap](https://support.google.com/webmasters/answer/7451001) and [Bing Webmaster Tools, submit sitemaps](https://www.bing.com/webmasters/help/Sitemaps-3b5cf6ed). The agent does not create or touch these accounts.
6. Optionally set `PROD_DEPLOY_ENABLED` back to something else after the deploy, so nothing can deploy until you decide.

## Rollback

Set `PROD_DEPLOY_ENABLED` off to stop further deploys. To take the site down, remove the Custom Domain in the dashboard (Workers & Pages > `harborclaw` > Settings > Domains & Routes) or delete the Worker `harborclaw`. Revoke the prod token to stop all production deploys.
