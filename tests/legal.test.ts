import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_SLUGS, legalBody } from '../src/content/legal';
import { coffeeTiers } from '../src/content/coffee';

const built = existsSync('dist');
const read = (f: string) => readFileSync(f, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

describe('legal drafts', () => {
  for (const lang of ['en', 'zh-tw'] as const) for (const slug of LEGAL_SLUGS) {
    it(`${lang}/${slug}: draft banner, open points marked, contact, no "not legal advice" line`, () => {
      const t = legalBody(slug, lang);
      expect(t.startsWith('> **')).toBe(true); // banner first
      expect(t).toContain('[Lman to decide]');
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
  it('privacy claim "no cookies / no third-party scripts" is true of the source', () => {
    const files = walk('src').filter((f) => /\.(ts|astro)$/.test(f) && !f.startsWith('src/lib/extract') && f !== 'src/content/legal.ts');
    for (const f of files) {
      const s = read(f);
      expect(s, f).not.toMatch(/document\.cookie|localStorage|sessionStorage|Set-Cookie|cloudflareinsights|googletagmanager|gtag\(/);
    }
  });
});

describe.skipIf(!built)('legal pages in the build (run `npm run build` first)', () => {
  for (const lang of ['en', 'zh-tw']) for (const slug of LEGAL_SLUGS) {
    it(`/${lang}/${slug}/ shows the banner, stays noindex, no stub text`, () => {
      const h = read(`dist/${lang}/${slug}/index.html`);
      expect(h).toMatch(/<blockquote>\s*<p><strong>(Draft for review|草稿，待審閱)/);
      expect(h).toContain('name="robots" content="noindex');
      expect(h).not.toMatch(/placeholder page|佔位頁面/);
      expect(existsSync(`dist/${lang}/${slug}.md`)).toBe(true);
    });
  }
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
});
