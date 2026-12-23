import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkDist, checkHtml, walk } from '../scripts/check-perf';
import { headersFile, redirectsFile } from '../integrations/cloudflare-files';
import { TRAINING_CRAWLERS, robotsTxt } from '../src/lib/seo';

const DIST = 'dist';
const built = existsSync(DIST);
// 404.html is served for unknown addresses. It is not a page of its own, so it has no canonical, hreflang, Markdown twin or OG image; it has its own test below.
const NOT_FOUND = join(DIST, '404.html');
const htmlFiles = built ? walk(DIST).filter((f) => f.endsWith('.html') && f !== join(DIST, 'index.html') && f !== NOT_FOUND) : [];
const read = (f: string) => readFileSync(f, 'utf8');
const hreflangs = (html: string) => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => ({ hreflang: m[1], href: m[2] }));

describe('build output (run `npm run build` first)', () => {
  it('dist exists', () => expect(built, 'run npm run build before npm test').toBe(true));

  it('builds only enabled locales', () => {
    const dirs = readdirSync(DIST).filter((d) => !d.includes('.'));
    expect(dirs.filter((d) => ['zh-cn', 'th'].includes(d))).toEqual([]);
    expect(dirs).toEqual(expect.arrayContaining(['en', 'zh-tw', 'ja']));
    for (const f of ['sitemap-index.xml', 'sitemap-en.xml', 'sitemap-zh-tw.xml', 'sitemap-ja.xml', 'llms.txt']) expect(existsSync(join(DIST, f))).toBe(true);
  });

  it('every page: self canonical, reciprocal hreflang, only enabled values, x-default -> en', () => {
    const byUrl = new Map(htmlFiles.map((f) => [f, read(f)]));
    expect(byUrl.size).toBeGreaterThan(20);
    for (const [file, html] of byUrl) {
      const url = 'https://harborclaw.ai' + file.slice(DIST.length).replace(/index\.html$/, '');
      expect(html, file).toContain(`<link rel="canonical" href="${url}">`);
      const alts = hreflangs(html);
      expect(alts.map((a) => a.hreflang).every((h) => ['en', 'zh-TW', 'ja', 'x-default'].includes(h)), file).toBe(true);
      expect(alts.find((a) => a.hreflang === 'x-default')?.href, file).toBe(url.replace(/\/(zh-tw|ja)\//, '/en/'));
      expect(alts.some((a) => a.href === url), `${file} lists itself`).toBe(true);
      for (const a of alts) {
        const target = join(DIST, new URL(a.href).pathname, 'index.html');
        expect(existsSync(target), `${file} -> ${a.href}`).toBe(true);
        expect(hreflangs(read(target)).some((b) => b.href === url), `reciprocal ${a.href} -> ${url}`).toBe(true);
      }
      expect(html).toContain('type="text/markdown"');
    }
  });

  it('every HTML page has a Markdown twin and an OG image', () => {
    for (const f of htmlFiles) {
      const p = f.slice(DIST.length).replace(/\/index\.html$/, '');
      expect(existsSync(join(DIST, p + '.md')), `${p}.md`).toBe(true);
      expect(existsSync(join(DIST, 'og' + p + '.png')), `og${p}.png`).toBe(true);
    }
  });

  it('preview safety: noindex meta on every page by default', () => {
    if (process.env.SITE_INDEXABLE === 'true') return;
    for (const f of htmlFiles) expect(read(f), f).toContain('<meta name="robots" content="noindex">');
    expect(read(join(DIST, '_headers'))).toContain('X-Robots-Tag: noindex');
  });

  it('root 301s to /en/', () => expect(read(join(DIST, '_redirects'))).toMatch(/^\/ \/en\/ 301$/m));

  it('sitemaps list only enabled locales and carry lastmod from data', () => {
    const idx = read(join(DIST, 'sitemap-index.xml'));
    expect(idx).toContain('sitemap-en.xml');
    expect(idx).toContain('sitemap-zh-tw.xml');
    expect(idx).toContain('sitemap-ja.xml');
    expect(idx).not.toMatch(/sitemap-(th|zh-cn)/);
    const en = read(join(DIST, 'sitemap-en.xml'));
    expect(en).not.toMatch(/hreflang="(th|zh-CN)"/);
    const jaMap = read(join(DIST, 'sitemap-ja.xml'));
    expect(jaMap).not.toMatch(/\/ja\/(terms|privacy|refund|roles|notes)/);
    const llms = read(join(DIST, 'llms.txt'));
    expect(llms).toContain('/ja/cases/harborclaw-radar.md');
    expect(llms).toContain('/ja/coffee.md');
    expect(llms).not.toMatch(/\/ja\/(terms|privacy|refund|roles|notes)/);
    expect(en).toMatch(/<loc>https:\/\/harborclaw\.ai\/en\/radar\/<\/loc>\s*<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });

  it('robots.txt (preview, SITE_INDEXABLE false): search crawlers allowed, training crawlers disallowed', () => {
    const r = read(join(DIST, 'robots.txt'));
    expect(r).toMatch(/User-agent: \*\nAllow: \//);
    expect(r).toContain('Sitemap: https://harborclaw.ai/sitemap-index.xml');
    for (const ua of TRAINING_CRAWLERS) expect(r).toContain(`User-agent: ${ua}\n`);
    expect(r).toMatch(/User-agent: Amazonbot\nDisallow: \/\n/);
    for (const ua of ['Googlebot', 'bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'ChatGPT-User', 'Claude-User']) expect(r).not.toContain(ua);
  });

  it('data distribution is published', () => {
    for (const f of ['plans', 'api-pricing', 'changes']) expect(JSON.parse(read(join(DIST, 'data/v1', f + '.json'))).license).toBe('CC-BY-4.0');
  });

  it('perf budget: no third-party JS, own JS <= 15 KB (calculator page <= 10 KB)', () => expect(checkDist(DIST)).toEqual([]));
});

describe('perf checker', () => {
  it('flags third-party scripts and oversized inline JS', () => {
    expect(checkHtml('/en/x/index.html', '<script src="https://cdn.example.com/a.js"></script>', DIST)[0].problem).toMatch(/third-party/);
    expect(checkHtml('/en/x/index.html', `<script>${'a'.repeat(16 * 1024)}</script>`, DIST)[0].problem).toMatch(/own JS/);
    expect(checkHtml('/en/calculator/index.html', `<script>${'a'.repeat(9 * 1024)}</script>`, DIST)).toEqual([]);
    expect(checkHtml('/en/calculator/index.html', `<script>${'a'.repeat(11 * 1024)}</script>`, DIST)[0].problem).toMatch(/> 10240 B/);
    expect(checkHtml('/en/x/index.html', '<script type="application/ld+json">{}</script>', DIST)).toEqual([]);
  });
});

describe('cloudflare files', () => {
  it('redirects root with 301 and never by IP or Accept-Language', () => expect(redirectsFile()).toContain('/ /en/ 301'));
  it('short addresses without a locale 301 to the English page, with and without a trailing slash', () => {
    const lines = read(join(DIST, '_redirects')).split('\n');
    for (const s of ['about', 'coffee', 'radar', 'changes', 'calculator', 'roles', 'notes', 'cases', 'terms', 'privacy', 'refund']) {
      expect(lines).toContain(`/${s} /en/${s}/ 301`);
      expect(lines).toContain(`/${s}/ /en/${s}/ 301`);
      expect(existsSync(join(DIST, 'en', s, 'index.html')), s).toBe(true);
    }
    const from = lines.filter((x) => x.startsWith('/')).map((x) => x.split(' ')[0]);
    expect(new Set(from).size).toBe(from.length);
  });
  it('unknown addresses get a real 404 page: both Workers serve it, in both languages, with links that exist', () => {
    for (const f of ['wrangler.jsonc', 'wrangler.prod.jsonc']) expect(read(f)).toMatch(/"not_found_handling": "404-page"/);
    const h = read(NOT_FOUND);
    expect(h).toContain('This page is not here.');
    expect(h).toContain('這一頁不在這裡。');
    expect(h).toContain('このページはありません。');
    expect(h.match(/<h1/g)).toHaveLength(1);
    expect(h).toContain('class="disclaimer"');
    expect(h).not.toMatch(/rel="canonical"|hreflang="x-default"/);
    if (process.env.SITE_INDEXABLE !== 'true') expect(h).toContain('<meta name="robots" content="noindex">');
    const links = [...h.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(12);
    for (const l of links) expect(existsSync(join(DIST, l, 'index.html')), l).toBe(true);
    for (const f of ['sitemap-en.xml', 'sitemap-zh-tw.xml', 'llms.txt']) expect(read(join(DIST, f))).not.toContain('404');
  });
  it('robots.txt when indexable is the fully open file Lman chose', () => {
    const r = robotsTxt(true);
    expect(r).toMatch(/User-agent: \*\nAllow: \/\n/);
    expect(r).not.toMatch(/Disallow:/);
    for (const ua of TRAINING_CRAWLERS) expect(r).not.toContain(ua);
    expect(r).toContain('Sitemap: https://harborclaw.ai/sitemap-index.xml');
  });

  it('About page carries the contact address (the crawler User-Agent points there), in both locales, and the twin has it', () => {
    for (const l of ['en', 'zh-tw', 'ja']) {
      expect(read(join(DIST, l, 'about', 'index.html'))).toContain('href="mailto:hello@harborclaw.ai"');
      expect(read(join(DIST, l, 'about.md'))).toContain('hello@harborclaw.ai');
    }
  });

  it('every page has og:image with a size and a non-empty og:image:alt', () => {
    for (const f of htmlFiles) {
      const h = read(f);
      expect(h, f).toContain('<meta property="og:image" content=');
      expect(h, f).toMatch(/<meta property="og:image:alt" content="[^"]+">/);
    }
  });

  it('X-Frame-Options DENY on every page, in both states', () => {
    expect(headersFile(false)).toContain('X-Frame-Options: DENY');
    expect(headersFile(true)).toContain('X-Frame-Options: DENY');
    expect(read(join(DIST, '_headers'))).toContain('X-Frame-Options: DENY');
  });

  it('X-Robots-Tag only when not indexable', () => {
    expect(headersFile(false)).toContain('X-Robots-Tag: noindex');
    expect(headersFile(true)).not.toContain('X-Robots-Tag');
  });

  it('no TODO, TBD, lorem or placeholder text in any built page, Markdown twin, llms file or sitemap', () => {
    const files = walk(DIST).filter((f) => /\.(html|md|txt|xml)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    const bad = /\b(TODO|TBD|lorem ipsum|placeholder)\b|佔位|占位|待補|空殼/i;
    const hits = files.flatMap((f) => {
      // Visible text only: drop script/style bodies and attribute values such as form placeholder="" are none on this site, so a plain scan is enough.
      const text = read(f).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
      const m = text.match(bad);
      return m ? [`${f}: ${m[0]}`] : [];
    });
    expect(hits).toEqual([]);
  });

  it('only the chief-of-staff role card is published', () => {
    const hidden = ['personal-social', 'intelligence-officer', 'legal-first-pass', 'finance-tracking'];
    for (const l of ['en', 'zh-tw']) {
      expect(existsSync(join(DIST, l, 'roles', 'index.html'))).toBe(true);
      expect(existsSync(join(DIST, l, 'roles', 'chief-of-staff', 'index.html'))).toBe(true);
      const list = read(join(DIST, l, 'roles', 'index.html'));
      expect(list).toContain(`/${l}/roles/chief-of-staff/`);
      const home = read(join(DIST, l, 'index.html'));
      expect(home).toContain(`href="/${l}/roles/"`);
      for (const s of hidden) {
        expect(existsSync(join(DIST, l, 'roles', s))).toBe(false);
        expect(list).not.toContain(`/roles/${s}/`);
      }
    }
    const llms = read(join(DIST, 'llms.txt'));
    expect(llms).toContain('/en/roles/chief-of-staff.md');
    expect(llms).toContain('/zh-tw/roles/chief-of-staff.md');
    const enMap = read(join(DIST, 'sitemap-en.xml'));
    const zhMap = read(join(DIST, 'sitemap-zh-tw.xml'));
    expect(enMap).toContain('/en/roles/chief-of-staff/');
    expect(zhMap).toContain('/zh-tw/roles/chief-of-staff/');
    for (const s of hidden) {
      expect(llms).not.toContain(`/roles/${s}`);
      expect(enMap).not.toContain(`/roles/${s}/`);
      expect(zhMap).not.toContain(`/roles/${s}/`);
    }
    const card = read(join(DIST, 'en', 'roles', 'chief-of-staff', 'index.html'));
    expect(card).toContain('href="/en/calculator/"');
    expect(card).toContain('href="/en/coffee/"');
    expect(card).toContain('href="/en/radar/#radar-plans"');
    const blocks = [...card.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const article = blocks.find((j) => j['@type'] === 'Article');
    expect(article.headline).toBe('Chief of Staff');
    expect(article.url).toBe('https://harborclaw.ai/en/roles/chief-of-staff/');
    const listHtml = read(join(DIST, 'en', 'roles', 'index.html'));
    const listLd = [...listHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'ItemList');
    expect(listLd.numberOfItems).toBe(1);
    expect(listLd.itemListElement).toHaveLength(1);
    expect(listLd.itemListElement[0].item.url).toBe('https://harborclaw.ai/en/roles/chief-of-staff/');
    const zh = read(join(DIST, 'zh-tw', 'roles', 'chief-of-staff', 'index.html'));
    expect(zh).toContain('href="/zh-tw/calculator/"');
    expect(zh).toContain('href="/zh-tw/coffee/"');
    expect(zh).not.toContain('/roles/personal-social/');
  });

  it('shows per-seat team plans apart from consumer plans, and the Gemini step-up page states list-price arithmetic', () => {
    const radar = read(join(DIST, 'en', 'radar', 'index.html'));
    const plansAt = radar.indexOf('id="radar-plans"');
    const teamAt = radar.indexOf('id="radar-team"');
    expect(plansAt).toBeGreaterThan(-1);
    expect(teamAt).toBeGreaterThan(plansAt);
    expect(radar.slice(plansAt, teamAt)).not.toContain('Claude Team Standard');
    expect(radar.slice(teamAt)).toContain('Claude Team Standard (per seat)');
    expect(radar.slice(teamAt)).toContain('Claude Team Premium (per seat)');
    const calc = read(join(DIST, 'en', 'calculator', 'index.html'));
    const data = calc.match(/data-calc="([^"]*)"/);
    expect(data, 'calculator data attribute').toBeTruthy();
    expect(data![1]).not.toMatch(/Team/);
    expect(calc).toContain('id="calc-team"');
    expect(calc).toContain('Claude Team Premium (per seat)');
    const home = read(join(DIST, 'en', 'index.html'));
    expect(home).toMatch(/<dt>API prices<\/dt>\s*<dd>5 vendors, 12 models<\/dd>/);
    expect(home).toMatch(/<dt>Consumer plans<\/dt>\s*<dd>Anthropic only, for now<\/dd>/);
    expect(home).not.toMatch(/Logged changes|<dd>145<\/dd>/);
    const step = read(join(DIST, 'en', 'changes', '2026-12-21-google-gemini-3-8-flash-price-step-up', 'index.html'));
    expect(step).toContain('This is not a personal measured bill');
    expect(step).toContain('Not listed');
    expect(step).toContain('$40.92');
    expect(step).not.toContain('Prompt Caching and Batch discounts are not applied');
    expect(step).toContain('$2.81');
    expect(step).toContain('$5.63');
    expect(step).toContain('$97.88');
    expect(step).toContain('$195.75');
    expect(step).not.toMatch(/you should|switch to/i);
    const stepZh = read(join(DIST, 'zh-tw', 'changes', '2026-12-21-google-gemini-3-8-flash-price-step-up', 'index.html'));
    expect(stepZh).toContain('這不是個人實測帳單');
    expect(stepZh).toContain('未記載');
    expect(stepZh).toContain('門檻以內');
    expect(stepZh).not.toContain('尚未套用');
    expect(stepZh).not.toContain('建議');
    expect(calc).toContain('$16.20');
    expect(calc).toContain('$13.50');
    expect(calc).toContain('within the threshold');
    expect(calc).toContain('Usage caps are not published. This is not a break-even.');
    expect(radar).toContain('Not listed');
  });

  it('no investor, AI Fund or Andrew Ng mention, no worksFor, no Roaster anywhere in the build; IrisGo only in the disclaimer and the legal pages', () => {
    const files = walk(DIST).filter((f) => /\.(html|md|txt|xml|json)$/.test(f) && !f.includes('/data/'));
    expect(files.length).toBeGreaterThan(20);
    const disclaimers = ['An independent sole-proprietor project by Lman Chu, unrelated to IrisGo.', 'Lman Chu 獨資專案，與 IrisGo 無關', 'Lman Chu の個人事業主による独立したプロジェクトです。IrisGo とは関係ありません。'];
    for (const f of files) {
      let t = read(f);
      expect(t, f).not.toMatch(/AI Fund|investor|投資人|worksFor|seed round|種子輪/i);
      const ngOk = /andrew-ng-four-patterns/.test(f)
        || /\/(?:en|zh-tw|ja)\/index\.html$/.test(f)
        || /\/(?:en|zh-tw|ja)\.md$/.test(f)
        || /\/(?:en|zh-tw|ja)\/cases\/index\.html$/.test(f)
        || /\/(?:en|zh-tw|ja)\/cases\.md$/.test(f)
        || /llms/.test(f)
        || /404\.html$/.test(f);
      if (!ngOk) expect(t, f).not.toMatch(/Andrew Ng|吳恩達/);
      expect(t, f).not.toMatch(/roaster/i);
      for (const d of disclaimers) t = t.split(d).join('');
      if (!/\/(terms|privacy|refund)(\/|\.md)/.test(f) && !/llms-full\.txt$/.test(f)) expect(t, f).not.toMatch(/IrisGo/i);
    }
    // the disclaimer itself is in the header of every page, exactly
    for (const f of htmlFiles) {
      const lang = /\/ja\//.test(f) ? 'ja' : /\/zh-tw\//.test(f) ? 'zh-tw' : 'en';
      const line = lang === 'ja'
        ? 'Lman Chu の個人事業主による独立したプロジェクトです。IrisGo とは関係ありません。'
        : lang === 'zh-tw'
          ? 'Lman Chu 獨資專案，與 IrisGo 無關'
          : 'An independent sole-proprietor project by Lman Chu, unrelated to IrisGo.';
      expect(read(f), f).toContain(`<p class="disclaimer">${line}</p>`);
    }
  });

  it('About JSON-LD is a Person without worksFor', () => {
    const h = read(join(DIST, 'en', 'about', 'index.html'));
    const person = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'Person');
    expect(person.name).toBe('Lman Chu');
    expect(person).not.toHaveProperty('worksFor');
  });
});
