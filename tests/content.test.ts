import { describe, expect, it } from 'vitest';
import { Converter } from 'opencc-js';
import { DISCLAIMER } from '../src/i18n/disclaimer';
import { UI } from '../src/i18n/ui';
import { publishedRoles, ROLES, STATIC_PAGES } from '../src/content/static';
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

describe('role cards', () => {
  it('publishes only chief-of-staff', () => {
    expect(publishedRoles().map((r) => r.slug)).toEqual(['chief-of-staff']);
    for (const r of ROLES) if (r.slug !== 'chief-of-staff') expect(r.body).toBeUndefined();
    const slugs = getPages().map((p) => p.slug);
    expect(slugs).toContain('roles');
    expect(slugs).toContain('roles/chief-of-staff');
    expect(slugs.some((s) => /roles\/(personal-social|intelligence-officer|legal-first-pass|finance-tracking)/.test(s))).toBe(false);
  });
});

describe('disclaimer', () => {
  it('is exactly the text Lman decided on 2026-12-21', () => {
    expect(DISCLAIMER.en).toBe('An independent sole-proprietor project by Lman Chu, unrelated to IrisGo.');
    expect(DISCLAIMER['zh-tw']).toBe('Lman Chu 獨資專案，與 IrisGo 無關');
    expect(DISCLAIMER.ja).toBe('Lman Chu の個人事業主による独立したプロジェクトです。IrisGo とは関係ありません。');
  });
});
