import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Converter } from 'opencc-js';
import { coffeeMarkdown, coffeeTiers, coffeeView } from '../src/content/coffee';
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

describe.each(['en', 'zh-tw', 'ja'])('/%s/coffee/ built page', (l) => {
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

const HERO: Record<string, string> = {
  en: '<h1>One coffee a month. Something useful back.</h1>',
  'zh-tw': '<h1>每月一杯咖啡，換一包能直接用的東西。</h1>',
  ja: '<h1>毎月コーヒー1杯で、そのまま使えるツール一式を。</h1>',
};
const cupButton = (l: string, period: 'month' | 'year', price: number) =>
  l === 'zh-tw' ? `>就這杯，${period === 'month' ? '每月' : '每年'} US$${price}</a>`
    : l === 'ja' ? `>このカップにする、${period === 'month' ? '月額' : '年額'} US$${price}</a>`
      : `>Get this cup, US$${price}/${period}</a>`;
const RENEW: Record<string, RegExp[]> = {
  en: [/renews automatically/i, /cancel any time/i, /14.day/],
  'zh-tw': [/自動續訂/, /取消/, /14 天/],
  ja: [/自動で更新/, /キャンセル/, /14日/],
};

describe.each(['en', 'zh-tw', 'ja'] as const)('/%s/coffee/ version A: one coffee, one pack back', (l) => {
  const h = html(l);
  const text = h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  it('has the approved hero line', () => {
    expect(h).toContain(HERO[l]);
  });
  it('every button states its own price and period', () => {
    for (const t of LOCKED) {
      expect(h).toContain(cupButton(l, 'month', t.monthly));
      expect(h).toContain(cupButton(l, 'year', t.annual));
    }
  });
  it('states auto-renewal, cancelling and the refund near the top and again in the checkout bar', () => {
    const top = h.slice(h.indexOf('class="renew"'), h.indexOf('class="tiers"'));
    const bar = h.slice(h.indexOf('class="sum"'));
    for (const part of [top, bar]) for (const re of RENEW[l]) expect(part).toMatch(re);
  });
  it('has no donation or sponsorship wording and none of the old plan-table wording', () => {
    for (const t of [text, coffeeMarkdown(l)]) {
      expect(t).not.toMatch(/sponsor|donat|support me|\btips?\b|buy me a coffee|贊助|打賞|捐款|抖內|斗內|スポンサー|寄付|投げ銭|支援金/i);
      expect(t).not.toMatch(/Three plans|Continue to checkout|\bBilling\b|三種方案|計費週期|前往結帳/);
      expect(t).not.toMatch(/實測|PDF/);
    }
  });
  it('lists the uploaded files per cup, before the checkout bar, in the page and the Markdown twin', () => {
    const at = h.indexOf('id="files-title"');
    expect(at).toBeGreaterThan(h.indexOf('class="tiers"'));
    expect(at).toBeLessThan(h.indexOf('class="sum"'));
    const v = coffeeView(l);
    expect(v.packs.map((p) => p.files.reduce((n, f) => n + f.count, 0))).toEqual([2, 6, 3]);
    for (const p of v.packs) for (const f of p.files) { expect(h).toContain(f.name); expect(coffeeMarkdown(l)).toContain(f.name); }
    for (const s of ['role-card.template.md', 'role-card.schema.json', '2026-12']) expect(h).toContain(s);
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
    for (const l of ['en', 'zh-tw', 'ja'] as const) {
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

const DELIVERY: Record<string, { gh: string; portal: string; report: string; cards: string }> = {
  en: { gh: 'GitHub repository access benefit', portal: 'Polar customer portal', report: 'cross-model cost report', cards: 'delivered as a Polar file download, the same way as the monthly report' },
  'zh-tw': { gh: 'GitHub repository access 權益', portal: 'Polar 客戶入口', report: '跨模型成本試算', cards: '和每月報告一樣以 Polar 檔案下載提供' },
  ja: { gh: 'GitHub repository access', portal: '顧客ポータル', report: 'クロスモデルコスト試算', cards: 'Polar のファイルダウンロードで届きます' },
};

describe.each(['en', 'zh-tw', 'ja'])('/%s/coffee/ Roaster removed, delivery stated', (l) => {
  const h = html(l);
  const d = DELIVERY[l];
  it('has no Roaster section and no paid-listing wording; the page ends with the checkout bar', () => {
    expect(h).not.toMatch(/roaster|烘焙 Roaster|class="mail"|one line and one link|雷達頁上一行字/i);
    expect(h).not.toContain('mailto:');
    expect(h).not.toContain('class="roaster"');
  });
  it('states how it is delivered: Polar GitHub benefit for the repo, Polar file downloads from the customer portal', () => {
    expect(h).toContain('harborclaw/harborclaw-pro');
    expect(h).toContain(d.gh);
    expect(h).toContain(d.portal);
  });
  it('Americano: role-card early access is a Polar file download, right after the cost report line', () => {
    const report = h.indexOf(d.report);
    const cards = h.indexOf(d.cards);
    expect(report).toBeGreaterThan(0);
    expect(cards).toBeGreaterThan(report);
    expect(cards - report).toBeLessThan(400);
  });
});
