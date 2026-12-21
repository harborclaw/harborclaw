# Sources behind the Terms, Privacy and Refund drafts

Fetched 2026-12-21 from the official pages below. The drafts in `src/content/legal.ts` rest on these pages, not on memory. Where a source is silent, the draft says so or marks the point `[Lman to decide]`.

## Polar (merchant of record)

| Page | What the drafts take from it |
| --- | --- |
| [Merchant of Record](https://polar.sh/docs/merchant-of-record/introduction.md) | Polar is the legal seller and handles sales tax and VAT. You still owe income tax in your own country. |
| [Review checklist](https://polar.sh/docs/merchant-of-record/review-checklist.md) | A checkout must deliver something (success URL or a benefit). A public website and a verified support email are required; a business email on the site's domain is preferred (hence hello@harborclaw.ai). Polar's request user agent is `Polar/1.0 (+https://polar.sh)`: allow it through any bot protection. |
| [Acceptable Use Policy intro](https://polar.sh/docs/merchant-of-record/acceptable-use/introduction.md) and [full policy](https://polar.sh/legal/acceptable-use-policy) (effective 2026-10-01) | Templates, code and GitHub repository access are listed as acceptable. See "Risks for Lman" below. |
| [Refunds](https://polar.sh/docs/features/refunds.md) | Seller refunds net amount, Polar refunds the matching tax; payment fees are not returned; one-time purchases can revoke benefits; refunds cannot revoke subscription benefits (cancel or revoke the subscription separately); Polar can refund by itself to prevent a chargeback ("dispute_prevention") even if the seller's policy is "no refunds". |
| [Orders](https://polar.sh/docs/features/orders.md), [Orders and subscriptions](https://polar.sh/docs/concepts/orders-and-subscriptions.md) | Invoices and receipts, order statuses. |
| [Customer Portal](https://polar.sh/docs/features/customer-portal/introduction.md) | Cancellation, invoices, payment methods and benefits are self-service and cannot be turned off; card details never touch the seller's servers. |
| [GitHub Repository Access benefit](https://polar.sh/docs/features/benefits/github-access.md) | The buyer connects their GitHub account in checkout confirmation or the portal, requests an invite and accepts it on GitHub; Polar removes the collaborator when the benefit is revoked. The docs do not list which buyer fields reach the seller. The privacy draft therefore says only what the mechanism implies: the seller sees the GitHub username as a collaborator. Repositories must belong to a GitHub organization (personal accounts are not supported), and a paid GitHub plan bills per collaborator. |
| [License Keys benefit](https://polar.sh/docs/features/benefits/license-keys.md) | Activation limits are optional; subscription keys are revoked when the subscription ends. Used for the "activation limit" decision on Pour Over. |
| [Custom fields](https://polar.sh/docs/features/custom-fields.md) | A required checkbox at checkout is possible. Used for the optional EU consent checkbox. |
| [Taxes](https://polar.sh/docs/features/finance/taxes.md), [Tax-inclusive pricing](https://polar.sh/docs/features/tax-inclusive-pricing.md) | Tax is collected and remitted by Polar; refunds return the matching tax. |
| [Buyer terms](https://polar.sh/legal/checkout-buyer-terms) | The buyer buys from Polar and takes the use licence from the supplier under the supplier's own terms ("Supplier Agreement"). Refunds follow "the applicable refund policy" and law. Subscriptions auto-renew, can be cancelled with effect at the next billing cycle, and elapsed periods are not refundable except as required by law or where the product was not provided. The buyer terms do not mention the EU right of withdrawal. |
| [Master Services Terms](https://polar.sh/legal/master-services-terms) (seller side) | Section 6.1: Polar handles first-tier refund and cancellation requests. 6.2: the seller must supply information within 72 hours. 6.4: keep access through each paid period or give pro-rata refunds. 10.2: Polar may refund within 10 days (one-off) or 30 days from the last renewal (subscription) at its discretion, and in cases of error, fraud, likely chargeback, a missed 72-hour response, or legal requirement. The draft's 14-day refund is more generous than this; that is a choice for Lman. |
| [Privacy policy](https://polar.sh/legal/privacy-policy) | Polar is the controller of its own users' data; Stripe processes card data. The Harborclaw privacy page links to it instead of restating it. |

## Cloudflare

| Page | What the drafts take from it |
| --- | --- |
| [Web Analytics: About](https://developers.cloudflare.com/web-analytics/about/) | "Cloudflare Web Analytics does not collect or use your visitors' personal data." |
| [Data origin and collection](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/) | Collects minimum timing metrics; does not track individual end users across customers' properties. For sites not proxied through Cloudflare, beacon data goes to `cloudflareinsights.com/cdn-cgi/rum`. |
| [Web Analytics product page](https://www.cloudflare.com/web-analytics/) | "Does not use any client-side state, such as cookies or localStorage" and does not fingerprint individuals via IP address or User Agent. This is the source for the cookieless claim. |
| [Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/) | Edge analytics measure every request that reaches Cloudflare, which is why the page says Cloudflare processes request data as hosting provider. Also the exact snippet (`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "..."}'></script>`, section "Can I add Web Analytics to my site using a tag manager") and the CSP guidance: `script-src` needs `https://static.cloudflareinsights.com/beacon.min.js`; `connect-src` needs `'self'` for automatic injection or `cloudflareinsights.com` for manual embedding. |
| [Web Analytics: Get started](https://developers.cloudflare.com/web-analytics/get-started/) | Where the snippet goes (before the closing body tag) and that a token comes from the dashboard's Manage site. |

The site embeds the beacon only when the build env `PUBLIC_CF_WA_TOKEN` is set (docs/deploy.md). `_headers` sets no Content-Security-Policy, so nothing needs allowing today; if one is added, use the two entries above.

Final text (2026-12-21): the privacy page says what Cloudflare's docs say and labels it as such; it does not add a claim of its own.

## EU withdrawal right

| Page | What the drafts take from it |
| --- | --- |
| [Your Europe: Returns and the right of withdrawal](https://europa.eu/youreurope/citizens/consumers/shopping/returns/index_en.htm) | 14-day withdrawal without justification; online digital content is excluded once downloading or streaming has started after the consumer expressly agreed to lose the right. |
| [Your Europe: Guarantees FAQ](https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/faq/index_en.htm) | The three conditions: prior consent to immediate performance, acknowledgement of losing the right, and the supplier's confirmation. |
| [Commission: Consumer Rights Directive](https://commission.europa.eu/law/law-topic/consumer-protection-law/consumer-contract-law/consumer-rights-directive_en) | Background: the directive covers the right of withdrawal for online digital content. |

The directive text itself (EUR-Lex) blocked automated fetching, so the drafts quote only the Your Europe summaries. Whether a monthly subscription to a private repo counts as "digital content" or a "digital service" is a contested point; a streaming case is pending at the EU Court of Justice (C-234/25, seen in a search result, outcome not verified). The refund draft avoids the question by giving every buyer a 14-day refund.

## Not verified

- **Taiwan law.** Nothing here was checked against Taiwan statutes. The privacy draft names the Personal Data Protection Act only in general terms. Taiwan consumers may have their own online-purchase cancellation right; the 14-day refund default covers a longer period, but this was not confirmed.
- **GDPR Article 27** (EU representative for non-EU businesses) may apply to a Taiwan sole proprietor selling to EU buyers. The draft makes no claim either way and flags it.
- **UK buyers.** No UK source was fetched, so the refund draft speaks only about EU buyers.

## Risks for Lman (from the sources, not in the page text)

1. The Polar AUP puts "Trading and Financial Services" in its prohibited list, including "insights platforms" and content on "investment strategies"; the radar tracks AI prices, not financial products, but a reviewer could misread it. Describe the product plainly in the Polar "what you sell" field.
2. The AUP lists "advertising and sponsorship" and "directories and boards" among products it does not support or reviews closely. The coffee page's "Roaster" slot (one line and one link on the radar page) is handled by email, outside Polar. Keep it that way and do not put it in a Polar product.
3. A private GitHub repo benefit needs a GitHub organization (not a personal account); on a paid GitHub plan every buyer is a billed seat.

## robots.txt training crawlers

While `SITE_INDEXABLE` is false (the preview), `robots.txt` keeps ordinary crawlers allowed, so they can read the `noindex` header and meta, and disallows the AI training crawlers below. When it is true, `robots.txt` is the fully open file. The tokens come from the vendors' own docs and Cloudflare's crawler table (fetched 2026-12-21). Search and user-triggered agents are deliberately not listed.

| Token | Source |
| --- | --- |
| `GPTBot` | [OpenAI: Overview of OpenAI Crawlers](https://platform.openai.com/docs/bots): "Disallowing GPTBot indicates a site's content should not be used in training generative AI foundation models." |
| `ClaudeBot` | [Anthropic: Does Anthropic crawl data from the web](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): ClaudeBot collects web content that could contribute to training; restricting it excludes the site from training datasets. |
| `Google-Extended` | [Google: common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers): Google-Extended "doesn't have a separate HTTP request user agent string"; the robots.txt token "is used in a control capacity". The page leaves the product effect to a separate Google-Extended doc that was not fetched, so the claim here is only that it is Google's opt-out token for AI use. |
| `Applebot-Extended` | [Apple: About Applebot](https://support.apple.com/en-us/119829): disallowing Applebot-Extended opts content out of training Apple's generative foundation models. |
| `CCBot` | [Common Crawl: CCBot](https://commoncrawl.org/ccbot). Cloudflare lists it as an AI Crawler. |
| `Bytespider`, `Meta-ExternalAgent`, `FacebookBot`, `Amazonbot` | [Cloudflare AI Crawl Control: bots](https://developers.cloudflare.com/ai-crawl-control/reference/bots/) lists each as category "AI Crawler" with this user agent. |

Left allowed on purpose: `Googlebot`, `bingbot`, `Applebot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot` (search), and `ChatGPT-User`, `Claude-User`, `Perplexity-User` (user-triggered). Cloudflare also lists `Google-CloudVertexBot`; Google describes it as crawls requested by site owners for their own Vertex AI agents, so it is not a training crawler and is not listed.
