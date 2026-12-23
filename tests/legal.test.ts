import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_SLUGS, LEGAL_UPDATED, legalBody } from '../src/content/legal';
import { coffeeTiers } from '../src/content/coffee';

const built = existsSync('dist');
const read = (f: string) => readFileSync(f, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

describe('legal pages', () => {
  for (const lang of ['en', 'zh-tw'] as const) for (const slug of LEGAL_SLUGS) {
    it(`${lang}/${slug}: final text with one last-updated date, contact, no draft marker, no checkbox, no "not legal advice" line`, () => {
      const t = legalBody(slug, lang);
      expect(LEGAL_UPDATED).toBe('2026-12-23');
      expect(t.startsWith(`*${lang === 'en' ? 'Last updated' : '最後更新'}: ${LEGAL_UPDATED}*`)).toBe(true);
      expect(t.match(/\d{4}-\d{2}-\d{2}/g)).toEqual([LEGAL_UPDATED]);
      expect(t).not.toMatch(/Lman to decide|Draft for review|草稿|待審閱/);
      expect(t).not.toMatch(/checkbox|check box|核取|勾選/i);
      expect(t).toContain('hello@harborclaw.ai');
      expect(t).not.toMatch(/not legal advice|不構成法律建議/i);
      expect(t).not.toMatch(/\bTODO\b/);
    });
  }
  it('terms list every plan with its exact price and deliverables from data/coffee.json', () => {
    for (const lang of ['en', 'zh-tw'] as const) {
      const t = legalBody('terms', lang);
      for (const x of coffeeTiers()) {
        expect(t).toContain(`US$${x.price_monthly}`);
        expect(t).toContain(`US$${x.price_annual}`);
      }
    }
    const en = legalBody('terms', 'en');
    for (const s of ['private GitHub repo', 'cross-model cost report', 'exec role cards', 'license key for team and commercial use', 'Workflow JSON']) expect(en).toContain(s);
  });
  it('terms do not promise a PDF: the monthly report ships as Markdown only', () => {
    for (const lang of ['en', 'zh-tw'] as const) expect(legalBody('terms', lang)).not.toMatch(/PDF/);
  });
  it('terms state the positioning and Polar as merchant of record; refund covers EU withdrawal; privacy covers GitHub username and Cloudflare', () => {
    const terms = legalBody('terms', 'en');
    expect(terms).toMatch(/sole proprietor/);
    expect(terms).toMatch(/separate from IrisGo/);
    expect(terms).toMatch(/Merchant of Record/);
    expect(terms).toMatch(/CC BY 4\.0/);
    expect(legalBody('refund', 'en')).toMatch(/right of withdrawal/);
    const p = legalBody('privacy', 'en');
    expect(p).toMatch(/GitHub username/);
    expect(p).toMatch(/Cloudflare Web Analytics/);
    expect(p).toMatch(/No cookies/);
  });
  it('decided points are in the text (en)', () => {
    const t = legalBody('terms', 'en'), p = legalBody('privacy', 'en'), r = legalBody('refund', 'en');
    expect(t).toMatch(/renews every year/);
    expect(t).toMatch(/any number of their own devices/);
    expect(t).toMatch(/up to 5 people and up to 5 licence key activations/);
    expect(t).toMatch(/All rights reserved/);
    expect(t).toMatch(/Data under \/data\/v1\/ stays \*\*CC BY 4\.0/);
    expect(t).toMatch(/capped at the amount paid for the plan in the previous 12 months, including amounts collected by Polar as merchant of record/);
    expect(t).not.toMatch(/what you paid me/);
    expect(t).toMatch(/Republic of China \(Taiwan\)/);
    expect(t).toMatch(/Taipei District Court/);
    expect(t).toMatch(/at least 14 days before/);
    expect(t).toMatch(/do not promise a separate email notice/);
    expect(p).toMatch(/Cloudflare Email Routing/);
    expect(p).toMatch(/all three plans \(Drip, Americano and Pour Over\) include repo access/);
    expect(p).toMatch(/I process your GitHub username/);
    expect(p).not.toMatch(/repo access for Drip/);
    for (const w of ['Polar', 'GitHub', 'Cloudflare', 'Google']) expect(p).toContain(`**${w}`);
    expect(p).toMatch(/No EU representative under Article 27/);
    expect(p).toMatch(/24 months/);
    expect(p).toMatch(/5 years/);
    expect(r).toMatch(/full refund within 14 days of your first purchase/);
    expect(r).toMatch(/3 business days/);
    expect(r).toMatch(/licence key is revoked/);
    expect(r).toMatch(/within 7 days/);
    expect(r).toMatch(/not refundable after the 14 days/);
  });
  it('the four 2026-12-21 clauses are in Terms (en and zh-tw)', () => {
    const en = legalBody('terms', 'en'), zh = legalBody('terms', 'zh-tw');
    expect(en).toMatch(/The GitHub repo invite goes to 1 account, the buyer's\. This matches Polar's one-account invite\. Up to 5 people on the buyer's team may use the downloaded files/);
    expect(en).toMatch(/Drip and Americano are for personal, non-commercial use only\.\*\* Commercial use, or use by a team \(up to 5 people\), needs Pour Over/);
    expect(en).toMatch(/You keep the outputs you made[\s\S]*keep modifying the files you already have, but you may not redistribute them[\s\S]*keep their original licence/);
    expect(en).toMatch(/early access to new exec role cards[\s\S]*Polar File Downloads benefit, the same way as the monthly cost report/);
    for (const x of ['只發給 1 個帳號，也就是買家的帳號', '買家團隊最多 5 人可以使用下載的檔案', '僅限個人、非商業使用', '商業使用或團隊使用（最多 5 人）需要 Pour Over', '你保有用這些內容做出的成果', '可以繼續修改，但不可再散布', '維持取得當時的原授權', '以 Polar 的檔案下載（File Downloads）權益提供，方式與每月成本報告相同']) expect(zh).toContain(x);
    expect(LEGAL_UPDATED).toBe('2026-12-23');
  });
  it('decided points are in the text (zh-tw)', () => {
    const t = legalBody('terms', 'zh-tw'), p = legalBody('privacy', 'zh-tw'), r = legalBody('refund', 'zh-tw');
    for (const x of ['每年自動續約', '任意數量裝置', '最多 5 人', '保留所有權利', '台北地方法院', '至少 14 天']) expect(t).toContain(x);
    for (const x of ['Cloudflare Email Routing', 'Google Gmail', '第 27 條', '24 個月', '5 年']) expect(p).toContain(x);
    for (const x of ['14 天內可全額退款', '3 個工作天', 'License Key 會被撤銷', '7 天內']) expect(r).toContain(x);
  });
  it('privacy claim "no cookies / no third-party scripts" is true of the source', () => {
    const files = walk('src').filter((f) => /\.(ts|astro)$/.test(f) && !f.startsWith('src/lib/extract') && f !== 'src/content/legal.ts');
    for (const f of files) {
      const s = read(f);
      if (f === 'src/lib/analytics.ts') continue; // the one optional Cloudflare beacon
      expect(s, f).not.toMatch(/document\.cookie|localStorage|sessionStorage|Set-Cookie|cloudflareinsights|googletagmanager|gtag\(/);
    }
  });
});

describe.skipIf(!built)('legal pages in the build (run `npm run build` first)', () => {
  for (const lang of ['en', 'zh-tw']) for (const slug of LEGAL_SLUGS) {
    it(`/${lang}/${slug}/ has no draft banner, stays noindex, no stub text`, () => {
      const h = read(`dist/${lang}/${slug}/index.html`);
      expect(h).not.toMatch(/Draft for review|草稿，待審閱|Lman to decide/);
      expect(h).toContain(`${lang === 'en' ? 'Last updated' : '最後更新'}: ${LEGAL_UPDATED}`);
      expect(h).toContain('name="robots" content="noindex');
      expect(h).not.toMatch(/placeholder page|佔位頁面/);
      expect(existsSync(`dist/${lang}/${slug}.md`)).toBe(true);
    });
  }
  it('no draft or decide marker anywhere in the build output', () => {
    const bad = walk('dist').filter((f) => /\.(html|md|txt|xml|json)$/.test(f)).filter((f) => /Lman to decide|Draft for review|草稿，待審閱/.test(read(f)));
    expect(bad).toEqual([]);
  });
  it('footer links all three on every page, and the coffee page links them next to checkout', () => {
    for (const lang of ['en', 'zh-tw']) {
      for (const f of [`dist/${lang}/index.html`, `dist/${lang}/coffee/index.html`]) {
        const h = read(f);
        for (const s of LEGAL_SLUGS) expect(h, f).toContain(`href="/${lang}/${s}/"`);
      }
      const c = read(`dist/${lang}/coffee/index.html`);
      expect(c.indexOf('class="legalnote"')).toBeGreaterThan(-1);
      expect(c.indexOf('class="legalnote"')).toBeLessThan(c.indexOf('class="sum"'));
    }
  });
  it('zh-tw states the same two corrections', () => {
    const p = legalBody('privacy', 'zh-tw');
    expect(p).toMatch(/三個方案（Drip、Americano、Pour Over）都含 repo 存取/);
    expect(p).toMatch(/我會處理你的 GitHub 使用者名稱/);
    expect(p).not.toMatch(/Drip 方案的 repo 存取/);
    const t = legalBody('terms', 'zh-tw');
    expect(t).toMatch(/過去 12 個月內為該方案所付的金額，包含 Polar 以 merchant of record 身分代收的金額/);
    expect(t).not.toMatch(/實際付給我/);
  });
});
