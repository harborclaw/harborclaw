import { describe, expect, it } from 'vitest';
import { Converter } from 'opencc-js';
import { DISCLAIMER } from '../src/i18n/disclaimer';
import { UI } from '../src/i18n/ui';
import { STATIC_PAGES } from '../src/content/static';
import { changes } from '../src/lib/data';
import { dataset, faqPage, person, serialize, softwareApplication, webSite } from '../src/lib/jsonld';
import { alternates, getPages } from '../src/lib/pages';
import { validateData, makeAjv, readJson } from '../src/lib/schemas';
import { enabledLocales, REPORT_LOCALE_KEY } from '../src/config/site';

const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
// Character-level Simplified -> Traditional(Taiwan). Identity on already-Traditional text.
const toTw = Converter({ from: 'cn', to: 'tw' });
// Known false positives of the character-level converter on valid Traditional text.
// 台 (台灣) and 布 (散布, 公布) are standard in Taiwan; OpenCC's tw profile prefers 臺 and 佈.
const OK_CHARS = new Set<string>(['台', '布', '准']); // 准 is Traditional in 不准 / 准許 (insights card text)

describe('zh-tw text is Traditional (OpenCC)', () => {
  const zh = [
    ...strings(UI['zh-tw']),
    DISCLAIMER['zh-tw']!,
    ...STATIC_PAGES.flatMap((p) => [p.title['zh-tw'] ?? '', p.description['zh-tw'] ?? '', p.body('zh-tw')]),
    ...changes().flatMap((c) => strings(c.i18n?.['zh-tw'])),
    ...getPages().flatMap((p) => (p.locales.includes('zh-tw') ? [p.title('zh-tw'), p.description('zh-tw'), p.markdown('zh-tw')] : [])),
  ];
  it('contains no Simplified characters', () => {
    const bad: string[] = [];
    for (const s of zh) {
      const t = toTw(s);
      if (t === s) continue;
      const a = [...s], b = [...t];
      a.forEach((ch, i) => { if (ch !== b[i] && !OK_CHARS.has(ch)) bad.push(`${ch}->${b[i]} in "${s.slice(0, 40)}"`); });
    }
    expect(bad).toEqual([]);
  });
  it('detects Simplified text (sanity)', () => expect(toTw('这是简体中文')).not.toBe('这是简体中文'));
});

describe('disclaimer', () => {
  it('is verbatim', () => {
    expect(DISCLAIMER.en).toBe("I am Lman Chu, co-founder and COO of IrisGo.AI. Since 2024, I have also been a Founder in Residence at Andrew Ng's AI Fund, which led IrisGo's seed round. Harborclaw is my own experiment, separate from IrisGo. AI agents run the site. I publish what they do, and I publish the times I have to step in.");
    expect(DISCLAIMER['zh-tw']).toBe('Lman Chu，IrisGo.AI 共同創辦人暨營運長。2024 年起同時擔任吳恩達的 AI Fund Founder in Residence。IrisGo 種子輪由 AI Fund 領投。Harborclaw 是我自己的實驗，跟 IrisGo 分開。站交給一組 AI agent 跑。我公開他們做了什麼，也公開我哪次不得不插手。');
  });
});

describe('locales', () => {
  it('only en and zh-tw are enabled; report keys map to Hant/Hans', () => {
    expect([...enabledLocales]).toEqual(['en', 'zh-tw']);
    expect(REPORT_LOCALE_KEY['zh-tw']).toBe('zh-Hant');
    expect(REPORT_LOCALE_KEY['zh-cn']).toBe('zh-Hans');
  });
  it('hreflang never mentions disabled locales; x-default -> en', () => {
    for (const p of getPages()) {
      const a = alternates(p);
      expect(a.every((x) => ['en', 'zh-TW', 'x-default'].includes(x.hreflang))).toBe(true);
      if (p.locales.includes('en')) expect(a.at(-1)).toEqual({ hreflang: 'x-default', href: `https://harborclaw.ai/en/${p.slug ? p.slug + '/' : ''}` });
    }
  });
});

describe('JSON-LD', () => {
  it('Dataset links /data/v1 files, CC BY 4.0, dateModified', () => {
    const d = dataset('en', { name: 'n', description: 'd', dateModified: '2026-12-21', files: ['plans'] }) as Record<string, any>;
    expect(d['@type']).toBe('Dataset');
    expect(d.license).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(d.dateModified).toBe('2026-12-21');
    expect(d.distribution[0].contentUrl).toBe('https://harborclaw.ai/data/v1/plans.json');
  });
  it('WebSite, Person, SoftwareApplication types', () => {
    expect((webSite('en', 'x') as any)['@type']).toBe('WebSite');
    expect((person('en') as any).name).toBe('Lman Chu');
    expect((softwareApplication('en', { name: 'c', description: 'd' }) as any)['@type']).toBe('SoftwareApplication');
  });
  it('FAQPage refuses empty input; serialize escapes "<"', () => {
    expect(() => faqPage([])).toThrow();
    expect(serialize({ a: '</script>' })).not.toContain('</script>');
  });
});

describe('data schemas', () => {
  it('seed data validates', () => expect(validateData().filter((r) => !r.ok)).toEqual([]));
  it('rejects a record without source_url, with a bad currency, or an extra field', () => {
    const ajv = makeAjv();
    const v = ajv.compile(readJson('data/schema/api-pricing.schema.json'));
    const env = readJson<{ records: Record<string, unknown>[] }>('data/api-pricing.json');
    const rec = env.records[0];
    const { source_url: _s, ...noSource } = rec;
    expect(v({ ...env, records: [noSource] })).toBe(false);
    expect(v({ ...env, records: [{ ...rec, currency: 'usd' }] })).toBe(false);
    expect(v({ ...env, records: [{ ...rec, surprise: 1 }] })).toBe(false);
    expect(v({ ...env, records: [rec] })).toBe(true);
  });
  it('seed records all have https source_url and verified_at', () => {
    for (const f of ['plans', 'api-pricing', 'changes'])
      for (const r of readJson<{ records: { source_url: string; verified_at: string }[] }>(`data/${f}.json`).records) {
        expect(r.source_url).toMatch(/^https:\/\//);
        expect(r.verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
  });
});
