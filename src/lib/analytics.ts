// Cloudflare Web Analytics beacon. Off unless the build env PUBLIC_CF_WA_TOKEN is non-empty.
// Snippet form is Cloudflare's own (docs: developers.cloudflare.com/web-analytics/faq/, "Can I add Web Analytics to my site using a tag manager"):
//   <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "$SITE_TOKEN"}'></script>
// A module script is deferred by the browser, so it never blocks parsing.
export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

/** Returns the data-cf-beacon attribute value, or undefined when no usable token is configured. */
export function beaconAttr(token: string | undefined): string | undefined {
  const t = (token ?? '').trim();
  if (!t) return undefined;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(t)) throw new Error('PUBLIC_CF_WA_TOKEN has an unexpected format (letters, digits, - and _ only)');
  return JSON.stringify({ token: t });
}
