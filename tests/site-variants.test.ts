import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkDist } from '../scripts/check-perf';
import { INSIGHTS_SECTION, insightSchema, loadInsights } from '../src/lib/insights';
import { beaconAttr } from '../src/lib/analytics';
import { PUBLIC_DATA_V1 } from '../src/pages/data/v1/[file].json';
import { buildCopy, type SiteCopy } from './helpers/site-copy';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const read = (f: string) => readFileSync(f, 'utf8');
const htmlOf = (dist: string) => walk(dist).filter((f) => f.endsWith('.html'));
const ld = (html: string): any[] => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const BEACON = 'https://static.cloudflareinsights.com/beacon.min.js';
const SECTION = INSIGHTS_SECTION;

const card = (over: Record<string, unknown> = {}) => ({
  slug: 'fixture-card', locale: 'en', title: 'Fixture card', thesis: 'One sentence. A second one.',
  takeaways: ['first', 'second', 'third'], source_url: 'https://lmanchu.github.io/writing/fixture-card/',
  source_title: 'Fixture card', source_published: '2026-01-02', updated: '2026-01-03', ...over,
});
const put = (root: string, c: Record<string, unknown>) => {
  const dir = join(root, 'src/content/insights', String(c.locale)); // content folder keeps its internal name
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${c.slug}.json`), JSON.stringify(c, null, 2));
};

describe('insights schema and loader', () => {
  const dirWith = (files: Record<string, unknown>) => {
    const d = mkdtempSync(join(tmpdir(), 'insights-'));
    for (const [name, v] of Object.entries(files)) { const p = join(d, name); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); }
    return d;
  };
  it('accepts a valid card', () => expect(insightSchema.safeParse(card()).success).toBe(true));
  it('rejects: source on another site, not exactly 3 takeaways, a 3-sentence thesis, extra fields, bad dates, bad locale', () => {
    for (const bad of [
      card({ source_url: 'https://example.com/x/' }), card({ source_url: 'http://lmanchu.github.io/x/' }),
      card({ takeaways: ['a', 'b'] }), card({ takeaways: ['a', 'b', 'c', 'd'] }), card({ takeaways: ['a', '', 'c'] }),
      card({ thesis: 'One. Two. Three.' }), card({ thesis: '' }), card({ extra: 1 }),
      card({ source_published: '2026-13-40' }), card({ updated: 'yesterday' }), card({ locale: 'ja' }), card({ slug: 'Has Space' }),
    ]) expect(insightSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
  });
  it('loads cards and fails loudly, with the file name, on a bad one', () => {
    expect(loadInsights(dirWith({ 'en/fixture-card.json': card() })).map((c) => c.slug)).toEqual(['fixture-card']);
    expect(() => loadInsights(dirWith({ 'en/fixture-card.json': card({ source_url: 'https://example.com/' }) }))).toThrow(/en\/fixture-card\.json.*source_url/);
    expect(() => loadInsights(dirWith({ 'en/fixture-card.json': '{nope' }))).toThrow(/not valid JSON/);
    expect(() => loadInsights(dirWith({ 'en/other.json': card() }))).toThrow(/does not match the file name/);
    expect(() => loadInsights(dirWith({ 'zh-tw/fixture-card.json': card() }))).toThrow(/does not match its folder/);
    expect(loadInsights(dirWith({}))).toEqual([]);
  });
  it('the cards in the repo are valid, in both locales, and none shows the full Chinese name', () => {
    const cards = loadInsights();
    for (const l of ['en', 'zh-tw']) expect(cards.filter((c) => c.locale === l).length).toBeGreaterThan(0);
    for (const c of cards) expect(JSON.stringify(c)).not.toContain('朱宜振');
  });
});

describe('analytics beacon helper', () => {
  it('is off for empty or missing tokens, and rejects odd characters', () => {
    expect(beaconAttr(undefined)).toBeUndefined();
    expect(beaconAttr('')).toBeUndefined();
    expect(beaconAttr('  ')).toBeUndefined();
    expect(JSON.parse(beaconAttr('test-token')!)).toEqual({ token: 'test-token' });
    expect(() => beaconAttr('x"><script>')).toThrow();
  });
});

describe('build without token and without cards', () => {
  let site: SiteCopy;
  const built = () => (site ??= buildCopy((root) => rmSync(join(root, 'src/content/insights'), { recursive: true, force: true })));
  afterAll(() => site?.cleanup());

  it('emits no beacon, no insights pages, no nav link, no insights in sitemap, llms.txt or md twins; perf budget ok', () => {
    const { dist } = built();
    for (const f of htmlOf(dist)) { const h = read(f); expect(h, f).not.toContain('beacon.min.js'); expect(h, f).not.toContain('data-cf-beacon'); expect(h, f).not.toContain(`/${SECTION}/`); }
    for (const l of ['en', 'zh-tw']) {
      expect(existsSync(join(dist, l, SECTION))).toBe(false);
      expect(existsSync(join(dist, l, `${SECTION}.md`))).toBe(false);
      expect(read(join(dist, `sitemap-${l}.xml`))).not.toContain(`/${SECTION}/`);
    }
    expect(read(join(dist, 'llms.txt'))).not.toContain(`/${SECTION}`);
    expect(checkDist(dist)).toEqual([]);
  });
  it('/data/v1/ publishes exactly the three public files, not coffee.json or the schemas', () => {
    const { dist } = built();
    expect(readdirSync(join(dist, 'data', 'v1')).sort()).toEqual(['api-pricing.json', 'changes.json', 'plans.json']);
    expect(walk(join(dist, 'data')).map((f) => f.slice(dist.length)).sort()).toEqual(['/data/v1/api-pricing.json', '/data/v1/changes.json', '/data/v1/plans.json']);
    expect(PUBLIC_DATA_V1).toEqual(['plans', 'api-pricing', 'changes']);
    for (const f of walk(dist)) expect(f, f).not.toMatch(/coffee\.json|\.schema\.json/);
  });
  it('no draft or decide marker anywhere in the build output, and every JSON-LD block parses', () => {
    const { dist } = built();
    const bad = walk(dist).filter((f) => /\.(html|md|txt|xml|json)$/.test(f)).filter((f) => /Lman to decide|Draft for review|草稿，待審閱/.test(read(f)));
    expect(bad).toEqual([]);
    for (const f of htmlOf(dist)) expect(() => ld(read(f)), f).not.toThrow();
  });
});

describe('build with a fake token and fixture cards', () => {
  let site: SiteCopy;
  const built = () => (site ??= buildCopy((root) => {
    rmSync(join(root, 'src/content/insights'), { recursive: true, force: true });
    put(root, card());
    put(root, card({ locale: 'zh-tw', title: '範例卡片', thesis: '一句話。', source_title: '範例卡片' }));
    const cp = join(root, 'data/changes.json');
    const doc = JSON.parse(readFileSync(cp, 'utf8'));
    const { i18n: _drop, ...base } = doc.records[0];
    doc.records.push({ ...base, id: 'fixture-en-only-change', title: 'Fixture English-only change', summary: 'No zh-tw text on purpose.' });
    writeFileSync(cp, JSON.stringify(doc, null, 2));
    put(root, card({ slug: 'english-only', title: 'English only', source_url: 'https://lmanchu.github.io/writing/english-only/', source_title: 'English only' }));
  }, { PUBLIC_CF_WA_TOKEN: 'test-token' }));
  afterAll(() => site?.cleanup());

  it('the beacon is on every page, once, deferred (module script), with the token, and perf still passes', () => {
    const { dist } = built();
    const files = htmlOf(dist).filter((f) => f !== join(dist, 'index.html')); // the root redirect page has no layout
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const h = read(f);
      const tags = h.match(/<script[^>]*beacon\.min\.js[^>]*><\/script>/g) ?? [];
      expect(tags, f).toHaveLength(1);
      expect(tags[0]).toContain('type="module"');
      expect(tags[0]).toContain(`src="${BEACON}"`);
      expect(tags[0]).toContain('test-token');
      expect(h.indexOf(tags[0]), f).toBeGreaterThan(h.indexOf('</footer>'));
    }
    expect(checkDist(dist)).toEqual([]);
  });
  it('insights list, card pages, md twins, llms.txt and sitemaps exist for the fixture', () => {
    const { dist } = built();
    for (const l of ['en', 'zh-tw']) {
      expect(read(join(dist, l, SECTION, 'index.html'))).toContain('fixture-card');
      expect(existsSync(join(dist, l, SECTION, 'fixture-card', 'index.html'))).toBe(true);
      expect(existsSync(join(dist, l, SECTION, 'fixture-card.md'))).toBe(true);
      expect(read(join(dist, l, 'index.html'))).toContain(`href="/${l}/${SECTION}/"`); // nav link
      expect(read(join(dist, `sitemap-${l}.xml`))).toContain(`/${l}/${SECTION}/fixture-card/`);
      expect(read(join(dist, 'llms.txt'))).toContain(`/${l}/${SECTION}/fixture-card.md`);
    }
    expect(read(join(dist, 'en', SECTION, 'fixture-card.md'))).toContain('Read the full article on lmanchu.github.io');
    expect(read(join(dist, 'en', SECTION, 'fixture-card', 'index.html'))).toContain('href="https://lmanchu.github.io/writing/fixture-card/"');
  });
  it('the section is /notes/: no /insights/ URL in pages, sitemaps, llms.txt, md twins or JSON-LD, and the nav label is Notes / 觀點', () => {
    const { dist } = built();
    expect(SECTION).toBe('notes');
    for (const f of walk(dist).filter((x) => /\.(html|md|txt|xml|json)$/.test(x))) expect(read(f), f).not.toMatch(/\/insights(\/|\.md|")/);
    expect(existsSync(join(dist, 'en', 'insights'))).toBe(false);
    expect(read(join(dist, 'en', 'index.html'))).toContain('<a href="/en/notes/">Notes</a>');
    expect(read(join(dist, 'zh-tw', 'index.html'))).toContain('<a href="/zh-tw/notes/">觀點</a>');
  });
  it('hreflang pairs only where both locales have the card; canonical stays self', () => {
    const { dist } = built();
    const pair = read(join(dist, 'en', SECTION, 'fixture-card', 'index.html'));
    expect(pair).toContain(`hreflang="zh-TW" href="https://harborclaw.ai/zh-tw/${SECTION}/fixture-card/"`);
    expect(pair).toContain(`rel="canonical" href="https://harborclaw.ai/en/${SECTION}/fixture-card/"`);
    const only = read(join(dist, 'en', SECTION, 'english-only', 'index.html'));
    expect(only).not.toContain('hreflang="zh-TW"');
    expect(only).toContain(`rel="canonical" href="https://harborclaw.ai/en/${SECTION}/english-only/"`);
    expect(existsSync(join(dist, 'zh-tw', SECTION, 'english-only'))).toBe(false);
    expect(read(join(dist, 'zh-tw', SECTION, 'index.html'))).not.toContain('english-only');
    for (const f of htmlOf(dist)) expect(read(f), f).not.toMatch(/rel="canonical" href="https:\/\/lmanchu\.github\.io/);
  });
  it('/changes lists an entry that has no text in the locale, with its English text marked lang="en" and linked to the English page', () => {
    const { dist } = built();
    const zh = read(join(dist, 'zh-tw', 'changes', 'index.html'));
    expect(zh).toMatch(/<span lang="en"><a href="\/en\/changes\/fixture-en-only-change\/">Fixture English-only change<\/a><\/span>/);
    expect(zh).toContain('href="/zh-tw/changes/2026-12-21-google-gemini-3-8-flash-price-step-up/"'); // entries with zh-tw text stay as they were
    expect(zh).not.toMatch(/<span lang="en"><a href="\/en\/changes\/2026-12-21-google/);
    expect(existsSync(join(dist, 'zh-tw', 'changes', 'fixture-en-only-change'))).toBe(false); // no zh-tw page invented
    const en = read(join(dist, 'en', 'changes', 'index.html'));
    expect(en).toContain('href="/en/changes/fixture-en-only-change/"');
    expect(en).not.toContain('<span lang="en">');
  });
  it('JSON-LD: list is an ItemList of Article; a card is an Article by the site Person, based on the source, with inLanguage; Person sameAs has lmanchu.github.io', () => {
    const { dist } = built();
    const list = ld(read(join(dist, 'en', SECTION, 'index.html')))[0];
    expect(list['@type']).toBe('ItemList');
    expect(list.itemListElement.map((i: any) => i.item['@type'])).toEqual(['Article', 'Article']);
    const a = ld(read(join(dist, 'zh-tw', SECTION, 'fixture-card', 'index.html')))[0];
    expect(a).toMatchObject({ '@type': 'Article', author: { '@id': 'https://harborclaw.ai/#lman-chu' }, isBasedOn: 'https://lmanchu.github.io/writing/fixture-card/', inLanguage: 'zh-TW', headline: '範例卡片' });
    const about = ld(read(join(dist, 'en', 'about', 'index.html'))).find((x) => x['@type'] === 'Person');
    expect(about.sameAs).toContain('https://lmanchu.github.io/');
    expect(about['@id']).toBe(a.author['@id']);
  });
});

describe('repo slug after the move to the harborclaw org', () => {
  const OLD = ['lmanchu', 'harborclaw'].join('/'); // built from parts so this file does not contain it
  const SKIP = new Set(['node_modules', 'dist', '.git', '.astro', '.snapshots', '.wrangler']);
  const repoFiles = (d = '.'): string[] => readdirSync(d).flatMap((n) => (SKIP.has(n) ? [] : statSync(join(d, n)).isDirectory() ? repoFiles(join(d, n)) : [join(d, n)]));
  it('no file in the repo mentions the old slug (historical CHANGELOG and reports/ excepted)', () => {
    const hits = repoFiles().filter((f) => !/^(\.\/)?(CHANGELOG[^/]*|reports\/.*)$/.test(f) && !/\.(png|woff2?|ttf|ico)$/.test(f) && read(f).includes(OLD));
    expect(hits).toEqual([]);
  });
  it('REPO_URL, the origin check and the SOP point at harborclaw/harborclaw; lmanchu.github.io is untouched', () => {
    expect(read('src/config/site.ts')).toContain("'https://github.com/harborclaw/harborclaw'");
    expect(read('scripts/open-pr.ts')).toContain("'https://github.com/harborclaw/harborclaw.git', 'https://github.com/harborclaw/harborclaw-pro.git'");
    expect(read('docs/agent-sop.md')).toContain('`harborclaw/harborclaw`');
    expect(JSON.parse(read('package.json')).repository.url).toBe('git+https://github.com/harborclaw/harborclaw.git');
    expect(read('src/lib/jsonld.ts')).toContain("sameAs: ['https://lmanchu.github.io/']");
    expect(read('src/content/insights/en/who-holds-your-context.json')).toContain('https://lmanchu.github.io/writing/who-holds-your-context/');
  });
});

describe.skipIf(!existsSync('dist'))('the real build (run `npm run build` first)', () => {
  it('has no old repo slug and no /insights/ URL in any output file', () => {
    const OLD = ['lmanchu', 'harborclaw'].join('/');
    for (const f of walk('dist').filter((x) => /\.(html|md|txt|xml|json)$/.test(x))) {
      const t = read(f);
      expect(t, f).not.toContain(OLD);
      expect(t, f).not.toMatch(/\/insights(\/|\.md|")/);
    }
    expect(existsSync('dist/en/notes/index.html') && existsSync('dist/zh-tw/notes/index.html')).toBe(true);
  });
  it('has the three real cards in both locales, the nav link, and no full Chinese name in any header or card', () => {
    for (const l of ['en', 'zh-tw']) {
      for (const slug of ['bbs-rules-to-agent-rules', 'who-holds-your-context', 'you-cant-download-accountability']) {
        const h = read(`dist/${l}/${SECTION}/${slug}/index.html`);
        expect(h).not.toContain('朱宜振');
        expect(h).toContain(`href="https://lmanchu.github.io/writing/${slug}/"`);
        expect(h).toContain(`hreflang="${l === 'en' ? 'zh-TW' : 'en'}"`);
      }
      expect(read(`dist/${l}/index.html`)).toContain(`href="/${l}/${SECTION}/"`);
    }
    for (const f of htmlOf('dist')) { const h = read(f); const header = h.slice(h.indexOf('<header'), h.indexOf('</header>')); expect(header, f).not.toContain('朱宜振'); }
  });
});
