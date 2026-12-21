/**
 * L2 launch gate. Flipping SITE_INDEXABLE to true (Lman only) must not publish placeholder checkout links.
 * While SITE_INDEXABLE is false (the preview) nothing here applies and the build passes as before.
 */

/**
 * Production Polar checkout link forms. Polar's docs (polar.sh/docs/features/checkout/links) say a checkout link is "a permanent URL" but do not
 * print its host. The forms below come from Polar's open source server (server/polar/config.py): `CHECKOUT_LINK_HOST` is "buy.polar.sh" in
 * production, and without it a link is `https://<canonical host>/api/v1/checkout-links/{client_secret}/redirect`. The sandbox host
 * (`sandbox.polar.sh`, documented at polar.sh/docs/integrate/sandbox) is deliberately not accepted: a sandbox link must never go live.
 */
export function isPolarCheckoutUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  let u: URL;
  try { u = new URL(value); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  if (u.hostname === 'buy.polar.sh') return /^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname);
  if (u.hostname === 'polar.sh') return /^\/(checkout|api\/v1\/checkout-links)\/[A-Za-z0-9_-]+(\/redirect)?\/?$/.test(u.pathname);
  return false;
}

interface Tier { id: string; checkout?: { monthly?: unknown; annual?: unknown }; polar_product_id?: { monthly?: unknown; annual?: unknown } }

/** Returns one message per problem; empty means the gate passes. */
export function launchGateErrors(tiers: Tier[]): string[] {
  const errors: string[] = [];
  for (const t of tiers) {
    for (const period of ['monthly', 'annual'] as const) {
      const href = t.checkout?.[period];
      if (!isPolarCheckoutUrl(href)) errors.push(`coffee tier "${t.id}" ${period}: checkout href ${JSON.stringify(href)} is not an https Polar checkout URL`);
      const id = t.polar_product_id?.[period];
      if (id == null || id === '') errors.push(`coffee tier "${t.id}" ${period}: polar_product_id is ${id === '' ? 'empty' : 'null'}`);
    }
  }
  return errors;
}

export function assertLaunchGate(indexable: boolean, tiers: Tier[]): void {
  if (!indexable) return;
  const errors = launchGateErrors(tiers);
  if (errors.length) throw new Error(`Launch gate: SITE_INDEXABLE is true but the coffee page is not ready.\n  - ${errors.join('\n  - ')}`);
}
