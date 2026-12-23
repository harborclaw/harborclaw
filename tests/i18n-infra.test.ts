import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import { enabledLocales, LOCALE_LABEL } from '../src/config/site';
import { LEGAL_MACHINE_TRANSLATION, LEGAL_SLUGS, legalBody } from '../src/content/legal';
import { ui } from '../src/i18n/ui';
import { changeOwnText } from '../src/lib/change-text';
import { missingGlyphs } from '../src/lib/font-cmap';
import { findBanned, loadGlossary } from '../src/lib/glossary';
import { assertSameKeys, exact } from '../src/lib/locale-text';
import { ogDrawnText } from '../src/lib/og';
import { ogFontFor } from '../src/lib/og-fonts';
import { getPages } from '../src/lib/pages';
import { readJson } from '../src/lib/schemas';
import type { Change } from '../src/lib/data';
import { FONT_FILE_MAX, FONT_TOTAL_MAX, checkFontBytes, checkFontDir } from '../scripts/check-perf';

describe('locale lookup', () => {
  it('refuses a missing locale instead of returning English', () => {
    expect(() => exact({ en: 'only' }, 'ja', 'sample')).toThrow(/ja/);
    expect(ui('ja').nav.coffee.length).toBeGreaterThan(0);
    expect(() => ui('zh-cn')).toThrow(/zh-cn/);
    expect(() => ui('th')).toThrow(/th/);
  });
  it('fails a catalog whose keys differ from English', () => {
    expect(() => assertSameKeys({ a: '1', b: { c: '2' } }, { a: '1' }, 'partial')).toThrow(/keys differ/);
  });
  it('serves a complete catalog for every enabled locale', () => {
    for (const lang of enabledLocales) expect(ui(lang).nav.radar.length).toBeGreaterThan(0);
  });
});

describe('translation-gated pages', () => {
  it('builds ja only on translated pages, and keeps roles, notes and legal off', () => {
    const pages = getPages();
    expect(enabledLocales).toEqual(['en', 'zh-tw', 'ja']);
    for (const page of pages) {
      expect(page.locales.includes('zh-cn')).toBe(false);
      expect(page.locales.includes('th')).toBe(false);
      if (page.slug === 'terms' || page.slug === 'privacy' || page.slug === 'refund' || page.slug.startsWith('roles') || page.slug.startsWith('notes')) {
        expect(page.locales, page.slug).not.toContain('ja');
      }
      for (const lang of page.locales) expect(page.title(lang).length).toBeGreaterThan(0);
    }
    for (const slug of ['', 'about', 'cases', 'cases/harborclaw-radar', 'cases/block-buzz-healer', 'cases/anthropic-multi-agent-research', 'radar', 'changes', 'calculator', 'coffee']) {
      expect(pages.find((p) => p.slug === slug)?.locales, slug).toEqual(['en', 'zh-tw', 'ja']);
    }
    expect(pages.find((p) => p.slug.startsWith('changes/'))?.locales).toEqual(['en', 'zh-tw', 'ja']);
  });
  it('does not give a non-English change the English title', () => {
    const c = { title: 'English title', summary: 'English summary', i18n: {} } as Change;
    expect(changeOwnText(c, 'en')?.title).toBe('English title');
    expect(changeOwnText(c, 'ja')).toBeUndefined();
    expect(changeOwnText(c, 'zh-tw')).toBeUndefined();
  });
});

describe('legal pages stay out of machine translation', () => {
  it('is marked and refuses an untranslated locale', () => {
    expect(LEGAL_MACHINE_TRANSLATION).toBe(false);
    expect(() => legalBody('terms', 'ja')).toThrow(/machine-translation/);
    expect(() => legalBody('privacy', 'zh-cn')).toThrow(/machine-translation/);
    expect(() => legalBody('refund', 'th')).toThrow(/machine-translation/);
  });
});

describe('glossary', () => {
  const glossary = loadGlossary();
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(readJson('src/i18n/glossary.schema.json'));
  const required: Record<string, string> = {
    'cache-read-share': 'cache-read share',
    'not-listed': 'Not listed',
    'coffee-pass': 'Coffee Pass',
    verified: 'verified',
    'list-price': 'list price',
    'sole-proprietor': 'sole proprietor',
    'effective-monthly-cost': 'effective monthly cost',
  };

  it('matches the schema and the required terms', () => {
    expect(validate(glossary), JSON.stringify(validate.errors)).toBe(true);
    for (const [id, en] of Object.entries(required)) {
      const term = glossary.terms.find((t) => t.id === id);
      expect(term, id).toBeTruthy();
      expect(term!.en).toBe(en);
      expect(term!.ja).not.toBe(term!['zh-tw']);
      expect(term!.ja).not.toBe(term!.en);
      expect(findBanned(`${term!.en}\n${term!['zh-tw']}\n${term!.ja}`, glossary.banned)).toEqual([]);
    }
  });
  it('matches banned words on boundaries and keeps legal slugs out of machine translation', () => {
    expect(findBanned('please donate and sponsor', glossary.banned).sort()).toEqual(['donate', 'sponsor']);
    expect(findBanned('sponsorship', glossary.banned)).toEqual([]);
    expect(findBanned('打賞一下', glossary.banned)).toEqual(['打賞']);
    expect(glossary.machine_translation.excluded_slugs).toEqual([...LEGAL_SLUGS]);
    expect(glossary.banned).toEqual(['IrisGo', 'AI Fund', 'Andrew Ng', 'sponsor', 'donate', '打賞', 'you should']);
  });
});

describe('OG font subsets', () => {
  it('covers every character drawn for an enabled locale', () => {
    const pages = getPages();
    for (const lang of enabledLocales) {
      const face = ogFontFor(lang);
      const font = readFileSync(face.file);
      const text = pages.filter((p) => p.locales.includes(lang)).map((p) => {
        const og = p.og?.(lang) ?? {};
        return ogDrawnText({
          title: og.title ?? p.title(lang),
          subtitle: og.subtitle ?? p.description(lang),
          badge: LOCALE_LABEL[lang],
        });
      }).join('');
      expect(missingGlyphs(font, text), `${lang} ${face.file}`).toEqual([]);
    }
  });
  it('selects the JP subset for ja and covers the glossary', () => {
    const face = ogFontFor('ja');
    expect(face.file).toBe('assets/fonts/NotoSansJP-Bold-subset.otf');
    expect(face.family).toBe('Noto Sans JP');
    const font = readFileSync(face.file);
    const text = loadGlossary().terms.map((t) => t.ja).join('') + 'ぁんァン日本語…·';
    expect(missingGlyphs(font, text)).toEqual([]);
    expect(ogFontFor('zh-tw').file).not.toBe(face.file);
  });
  it('rejects a multi-megabyte subset and accepts the committed files', () => {
    expect(checkFontBytes([{ file: 'huge.otf', size: 3 * 1024 * 1024 }])[0].problem).toMatch(/font subset/);
    const two = checkFontBytes([
      { file: 'a.otf', size: FONT_FILE_MAX },
      { file: 'b.otf', size: FONT_FILE_MAX },
    ]);
    expect(two.some((f) => /total/.test(f.problem))).toBe(true);
    expect(checkFontDir()).toEqual([]);
    expect(FONT_TOTAL_MAX).toBe(1024 * 1024);
  });
});
