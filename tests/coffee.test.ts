import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Converter } from 'opencc-js';
import { coffeeMarkdown, coffeeTiers } from '../src/content/coffee';
import { readJson } from '../src/lib/schemas';

const html = (l: string) => readFileSync(`dist/${l}/coffee/index.html`, 'utf8');
const LOCKED = [
  { id: 'drip', monthly: 3, annual: 30 },
  { id: 'americano', monthly: 5, annual: 50 },
  { id: 'pourover', monthly: 10, annual: 100 },
];

describe('data/coffee.json (single source for the page and the Polar mapping)', () => {
  it('holds the locked prices and tier ids', () => {
    expect(coffeeTiers().map((t) => ({ id: t.id, monthly: t.price_monthly, annual: t.price_annual }))).toEqual(LOCKED);
  });
  it('annual is the 10-cup Coffee Pass (10 x monthly, 2 free cups, 12 months)', () => {
    for (const t of coffeeTiers()) expect(t.coffee_pass).toEqual({ paid_cups: 10, free_cups: 2, months: 12 });
  });
  it('checkout hrefs are live Polar checkout links, one per plan and period, all different', () => {
    const all = coffeeTiers().flatMap((t) => [t.checkout.monthly, t.checkout.annual]);
    for (const h of all) expect(h).toMatch(/^https:\/\/buy\.polar\.sh\/polar_cl_[A-Za-z0-9]+$/);
    expect(new Set(all).size).toBe(6);
  });
});

describe.each(['en', 'zh-tw'])('/%s/coffee/ built page', (l) => {
  const h = html(l);
  it('shows every locked price and none of the old ones', () => {
    for (const t of LOCKED) { expect(h).toContain(`US$${t.monthly}<`); expect(h).toContain(`US$${t.annual}<`); }
    for (const old of ['US$12', 'US$29', 'US$120', 'US$290', '$5<', '>$50<']) expect(h.replace(/US\$/g, 'US')).not.toContain(old.replace(/US\$/g, 'US'));
  });
  it('has no proposed / TBD / Specialty wording', () => {
    expect(h).not.toMatch(/proposed|\bTBD\b|暫定|待定|尚未定案|specialty/i);
  });
  it('is zero-JS and has exactly one checkout bar with a Polar link per tier and period', () => {
    expect(h).not.toMatch(/<script/i);
    expect(h.match(/class="sum"/g)).toHaveLength(1);
    const bar = h.slice(h.indexOf('class="sum"'));
    const hrefs = [...bar.matchAll(/class="cta p[ma]" href="([^"]+)"/g)].map((m) => m[1]).sort();
    expect(hrefs).toEqual(coffeeTiers().flatMap((t) => [t.checkout.annual, t.checkout.monthly]).sort());
    expect([...h.matchAll(/class="cta /g)]).toHaveLength(6);
  });
  it('is noindex while SITE_INDEXABLE is false', () => {
    if (process.env.SITE_INDEXABLE !== 'true') expect(h).toContain('<meta name="robots" content="noindex">');
  });
  it('has the site header disclaimer and a single h1', () => {
    expect(h).toContain('class="disclaimer"');
    expect(h.match(/<h1/g)).toHaveLength(1);
  });
});

describe('copy', () => {
  it('zh-tw coffee page contains no Simplified characters (OpenCC)', () => {
    const text = html('zh-tw').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    const toTw = Converter({ from: 'cn', to: 'tw' });
    expect(toTw(text)).toBe(text);
    expect(text).toContain('手沖 Pour Over');
    expect(text).toContain('滴濾 Drip');
  });
  it('markdown twin lists every tier and price', () => {
    for (const l of ['en', 'zh-tw'] as const) {
      const md = coffeeMarkdown(l);
      for (const t of LOCKED) { expect(md).toContain(`US$${t.monthly}`); expect(md).toContain(`US$${t.annual}`); }
      expect(md).not.toMatch(/proposed|TBD|暫定|specialty/i);
    }
    expect(coffeeMarkdown('en')).toContain('Pour Over');
  });
  it('weekly report uses coffee.pour_over_cups and never specialty_cups', () => {
    const props = (readJson('reports/schema/weekly.schema.json') as any).properties.coffee.properties;
    expect(Object.keys(props)).toEqual(['drip_cups', 'americano_cups', 'pour_over_cups', 'amount_usd', 'api_cost_usd_per_day', 'radar_runway_days']);
  });
});

describe.each(['en', 'zh-tw'])('/%s/coffee/ Roaster removed, delivery stated', (l) => {
  const h = html(l);
  it('has no Roaster section and no paid-listing wording; the page ends with the checkout bar', () => {
    expect(h).not.toMatch(/roaster|烘焙 Roaster|class="mail"|one line and one link|雷達頁上一行字/i);
    expect(h).not.toContain('mailto:');
    expect(h).not.toContain('class="roaster"');
  });
  it('states how it is delivered: Polar GitHub benefit for the repo, Polar file downloads from the customer portal', () => {
    expect(h).toContain('harborclaw/harborclaw-pro');
    expect(h).toContain(l === 'en' ? "GitHub repository access benefit" : 'GitHub repository access 權益');
    expect(h).toContain(l === 'en' ? 'Polar customer portal' : 'Polar 客戶入口');
  });
  it('Americano: role-card early access is a Polar file download, right after the cost report line', () => {
    const report = h.indexOf(l === 'en' ? 'cross-model cost report' : '跨模型成本實測');
    const cards = h.indexOf(l === 'en' ? 'delivered as a Polar file download, the same way as the monthly report' : '和每月報告一樣以 Polar 檔案下載提供');
    expect(report).toBeGreaterThan(0);
    expect(cards).toBeGreaterThan(report);
    expect(cards - report).toBeLessThan(400);
  });
});
