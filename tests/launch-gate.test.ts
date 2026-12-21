import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assertLaunchGate, isPolarCheckoutUrl, launchGateErrors } from '../src/lib/launch-gate';
import { buildCopy } from './helpers/site-copy';

const real = JSON.parse(readFileSync('data/coffee.json', 'utf8')).tiers;
const placeholders = real.map((t: any) => ({
  ...t,
  checkout: { monthly: `#checkout-${t.id}-monthly`, annual: `#checkout-${t.id}-annual` },
  polar_product_id: { monthly: null, annual: null },
}));
const ready = real.map((t: any) => ({
  ...t,
  checkout: { monthly: `https://buy.polar.sh/polar_cl_${t.id}m`, annual: `https://buy.polar.sh/polar_cl_${t.id}a` },
  polar_product_id: { monthly: `prod_${t.id}m`, annual: `prod_${t.id}a` },
}));

describe('isPolarCheckoutUrl', () => {
  it('accepts production Polar checkout link forms', () => {
    expect(isPolarCheckoutUrl('https://buy.polar.sh/polar_cl_abc123')).toBe(true);
    expect(isPolarCheckoutUrl('https://polar.sh/checkout/polar_c_abc')).toBe(true);
    expect(isPolarCheckoutUrl('https://polar.sh/api/v1/checkout-links/polar_cl_abc/redirect')).toBe(true);
  });
  it('rejects placeholders, http, other hosts, lookalikes, sandbox, credentials and ports', () => {
    for (const bad of ['#checkout-drip-monthly', '', 'http://buy.polar.sh/polar_cl_abc', 'https://example.com/polar_cl_abc', 'https://buy.polar.sh.evil.test/x', 'https://evilbuy.polar.sh/x',
      'https://sandbox.polar.sh/checkout/x', 'https://sandbox-buy.polar.sh/x', 'https://user:pw@buy.polar.sh/x', 'https://buy.polar.sh:8443/x', 'https://buy.polar.sh/', 'javascript:alert(1)', 'https://polar.sh/', 'https://polar.sh/docs/x'])
      expect(isPolarCheckoutUrl(bad), bad).toBe(false);
    expect(isPolarCheckoutUrl(null)).toBe(false);
    expect(isPolarCheckoutUrl(undefined)).toBe(false);
  });
});

describe('launch gate', () => {
  it('the real data/coffee.json passes the gate: 6 live Polar links and 6 product ids', () => {
    expect(launchGateErrors(real)).toEqual([]);
    expect(() => assertLaunchGate(true, real)).not.toThrow();
  });
  it('placeholder data passes while not indexable and fails when indexable', () => {
    expect(() => assertLaunchGate(false, placeholders)).not.toThrow();
    const errors = launchGateErrors(placeholders);
    expect(errors.some((e) => e.includes('checkout href'))).toBe(true);
    expect(errors.some((e) => e.includes('polar_product_id is null'))).toBe(true);
    expect(() => assertLaunchGate(true, placeholders)).toThrow(/Launch gate/);
  });
  it('real checkout links but one null product id still fails; fully ready passes', () => {
    const oneNull = structuredClone(ready); oneNull[1].polar_product_id.annual = null;
    expect(launchGateErrors(oneNull)).toEqual([expect.stringContaining('polar_product_id is null')]);
    expect(() => assertLaunchGate(true, oneNull)).toThrow();
    expect(() => assertLaunchGate(true, ready)).not.toThrow();
  });
  it('one bad href among good ones fails', () => {
    const bad = structuredClone(ready); bad[0].checkout.monthly = '#checkout-drip-monthly';
    expect(launchGateErrors(bad)).toEqual([expect.stringContaining('"drip" monthly')]);
  });
});

describe('launch gate in the build', () => {
  it('SITE_INDEXABLE=true with placeholder data fails the build', () => {
    expect(() => buildCopy((root) => {
      const f = join(root, 'data/coffee.json');
      const d = JSON.parse(readFileSync(f, 'utf8'));
      d.tiers = placeholders;
      writeFileSync(f, JSON.stringify(d));
    }, { SITE_INDEXABLE: 'true' })).toThrow();
  }, 120_000);
  it('SITE_INDEXABLE=true with real links and product ids builds, and the page is indexable', () => {
    const site = buildCopy((root) => {
      const f = join(root, 'data/coffee.json');
      const d = JSON.parse(readFileSync(f, 'utf8'));
      d.tiers = ready;
      writeFileSync(f, JSON.stringify(d));
    }, { SITE_INDEXABLE: 'true' });
    try {
      expect(readFileSync(join(site.dist, 'robots.txt'), 'utf8')).not.toContain('Disallow');
      expect(readFileSync(join(site.dist, '_headers'), 'utf8')).not.toContain('X-Robots-Tag');
    } finally { site.cleanup(); }
  }, 120_000);
});
