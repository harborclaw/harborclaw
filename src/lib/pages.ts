import { enabledLocales, HREFLANG, SITE_URL, type Locale } from '../config/site';
import { STATIC_PAGES } from '../content/static';
import { coffeeDescription, coffeeMarkdown, coffeeTitle } from '../content/coffee';
import { CASES, casesMarkdown, casesOg, casesText, inLocale } from '../content/cases';
import { calcText } from '../i18n/calc';
import { assertEnabledUiCatalogs, ui } from '../i18n/ui';
import { changeOwnText } from './change-text';
import { exact, localesPresent } from './locale-text';
import { PRESETS } from './calc';
import { INSIGHTS_SECTION, insightsFor, loadInsights, type Insight } from './insights';
import { mdLink, mdText, mdUrl } from './escape';
import { apiPrices, changes, formatPrice, maxDate, plans } from './data';
import { GEMINI_STEP_ID, geminiStepMarkdown } from './scenarios';
import { teamPlansCopy } from './team-plans';

export type PageKind = 'static' | 'radar' | 'changes' | 'calculator' | 'change' | 'coffee' | 'insights' | 'insight' | 'cases' | 'case';

export interface Page {
  /** Locale-less slug: '' (home), 'radar', 'changes/<id>' ... */
  slug: string;
  kind: PageKind;
  /** Enabled locales that have this page. */
  locales: Locale[];
  title: (l: Locale) => string;
  description: (l: Locale) => string;
  /** Markdown body (without the H1). Same content as the HTML page. */
  markdown: (l: Locale) => string;
  /** Words for the OG image when the bundled font subset lacks a glyph the page uses. Drop once the subset is rebuilt. */
  og?: (l: Locale) => { title?: string; subtitle?: string };
  lastmod?: string;
  changeId?: string;
  /** Set on 'insight' pages. */
  insightSlug?: string;
}

const EXTRA_UNIT: Record<string, { en: string; 'zh-tw': string; ja: string }> = {
  per_1m_cache_write_tokens: { en: 'per 1M cache-write tokens', 'zh-tw': '每百萬快取寫入 token', ja: 'キャッシュ書き込み100万トークンあたり' },
  per_1m_batch_input_tokens: { en: 'per 1M batch input tokens', 'zh-tw': '每百萬 Batch 輸入 token', ja: 'バッチ入力100万トークンあたり' },
  per_1m_batch_output_tokens: { en: 'per 1M batch output tokens', 'zh-tw': '每百萬 Batch 輸出 token', ja: 'バッチ出力100万トークンあたり' },
};
const unitLabel = (l: Locale, k: string, fallback: Record<string, string>): string => {
  const extra = EXTRA_UNIT[k];
  if (extra) return exact(extra, l, `unit ${k}`);
  return fallback[k] ?? k;
};

const enabled = (ls: readonly Locale[]) => ls.filter((l) => (enabledLocales as readonly string[]).includes(l));

export function pagePath(lang: Locale, slug: string): string {
  return slug ? `/${lang}/${slug}/` : `/${lang}/`;
}

/** Terms, Privacy, and Refund have no Japanese page. Japanese links use the English text, which is the source of record. */
export const LEGAL_JA_NOTE = '利用規約・プライバシー・返金ポリシーは英語版が正本です';
export function legalHref(lang: Locale, slug: string): string {
  return pagePath(lang === 'ja' ? 'en' : lang, slug);
}
export const mdPath = (lang: Locale, slug: string): string => (slug ? `/${lang}/${slug}.md` : `/${lang}.md`);
export const ogPath = (lang: Locale, slug: string): string => (slug ? `/og/${lang}/${slug}.png` : `/og/${lang}.png`);
export const absolute = (path: string): string => SITE_URL + path;

function planTable(l: Locale, rows: ReturnType<typeof plans>): string[] {
  const u = ui(l);
  const unit = (k: string) => unitLabel(l, k, u.units);
  const R = u.radar;
  const body = rows.map((r) => `| ${mdText(r.vendor)} | ${mdText(r.product)} | ${mdText(formatPrice(r.price, r.currency))} | ${mdText(unit(r.period))} | ${mdText(u.billing[r.billing] ?? r.billing)} | ${mdText(r.verified_at)} | ${mdLink(u.radar.source, r.source_url)} |`);
  return [
    `| ${R.vendor} | ${R.product} | ${R.price} | ${R.unit} | ${R.billing} | ${R.verified} | ${R.source} |`,
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...(body.length ? body : [`| ${R.noData} | | | | | | |`]),
  ];
}

export function radarMarkdown(l: Locale): string {
  const u = ui(l);
  const api = apiPrices();
  const pl = plans();
  const unit = (k: string) => unitLabel(l, k, u.units);
  const apiRows = api.map((r) => `| ${mdText(r.vendor)} | ${mdText(r.model)} | ${mdText(formatPrice(r.price, r.currency))} | ${mdText(unit(r.unit))} | ${mdText(r.tier ?? '')} | ${mdText(r.verified_at)} | ${mdLink(u.radar.source, r.source_url)} |`);
  const R = u.radar;
  const team = teamPlansCopy(l);
  const consumer = pl.filter((p) => p.segment !== 'team');
  const seats = pl.filter((p) => p.segment === 'team');
  return [
    `## ${R.api}`, '',
    `| ${R.vendor} | ${R.model} | ${R.price} | ${R.unit} | ${R.tier} | ${R.verified} | ${R.source} |`,
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...(apiRows.length ? apiRows : [`| ${R.noData} | | | | | | |`]), '',
    `## ${R.plans}`, '',
    ...planTable(l, consumer),
    '',
    `## ${team.title}`, '',
    team.note, '',
    ...planTable(l, seats),
  ].join('\n');
}

function changeText(c: ReturnType<typeof changes>[number], l: Locale) {
  return changeOwnText(c, l);
}

export function changeMarkdown(c: ReturnType<typeof changes>[number], l: Locale): string {
  const u = ui(l);
  const t = changeText(c, l)!;
  const unit = c.unit ? unitLabel(l, c.unit, u.units) : c.period ? unitLabel(l, c.period, u.units) : '';
  const lines = [mdText(t.summary), ''];
  lines.push(`- ${mdText(`${c.vendor} ${c.model ?? c.product}`)}: ${mdText(`${formatPrice(c.price, c.currency)} ${unit ?? ''}`)}`);
  if (c.previous_price != null) lines.push(`- ${u.changes.previous}: ${mdText(formatPrice(c.previous_price, c.currency))}`);
  if (c.effective_date) lines.push(`- ${u.changes.effective}: ${mdText(c.effective_date)}`);
  const src = mdUrl(c.source_url);
  lines.push(`- ${u.radar.verified}: ${mdText(c.verified_at)}`, `- ${u.radar.source}: ${src ? `<${src}>` : mdText(c.source_url)}`);
  if (c.id === GEMINI_STEP_ID) lines.push('', geminiStepMarkdown(l));
  return lines.join('\n');
}

export function changesMarkdown(l: Locale): string {
  const u = ui(l);
  const all = changes();
  if (!all.length) return u.changes.empty;
  // A locale lists every change. Entries without text in this locale show the English text, marked lang="en", and link to the English page.
  return all.map((c) => {
    const own = changeText(c, l);
    const href = (lang: Locale) => pagePath(lang, `changes/${encodeURIComponent(c.id)}`);
    if (own) return `- ${mdText(c.observed_at)} [${mdText(own.title)}](${href(l)})`;
    return `- ${mdText(c.observed_at)} <span lang="en">[${mdText(c.title)}](${href('en')})</span>`;
  }).join('\n');
}

export function calculatorMarkdown(l: Locale): string {
  const t = calcText(l);
  const radar = radarMarkdown(l);
  const team = radar.slice(radar.indexOf(`## ${teamPlansCopy(l).title}`));
  const scenarios = PRESETS.map((p) => `- ${t.presetNames[p.id]}: ${t.presetDescs[p.id]}`).join('\n');
  return `${t.intro}\n\n${t.assumptions.note}\n\n${t.noBreakEven}\n\n${t.wallNote}\n\n${scenarios}\n\n${t.priceOnly}\n\n${team}\n\n${radar.split('\n## ')[0]}`;
}

export function insightMarkdown(c: Insight, l: Locale): string {
  const u = ui(l).insights;
  return [
    mdText(c.thesis), '',
    `## ${u.takeaways}`, '',
    ...c.takeaways.map((t) => `- ${mdText(t)}`), '',
    `${u.source}: ${mdLink(c.source_title, c.source_url)} (${u.published}: ${mdText(c.source_published)}). ${u.updated}: ${mdText(c.updated)}.`, '',
    `**${mdLink(u.readFull, c.source_url)}**`,
  ].join('\n');
}

export function insightsMarkdown(l: Locale): string {
  const u = ui(l).insights;
  const cards = insightsFor(l);
  if (!cards.length) return u.empty;
  return cards.map((c) => `- [${mdText(c.title)}](${pagePath(l, `${INSIGHTS_SECTION}/${encodeURIComponent(c.slug)}`)}): ${mdText(c.thesis)}`).join('\n');
}

const PAGE_DESC = {
  radar: {
    en: 'API prices, consumer plans, and per-seat team plans, each with a source and verification date.',
    'zh-tw': '各家 AI 的 API 價格、個人訂閱方案與團隊每席價格，每筆附來源與驗證日期。',
    ja: '各社の API 価格、個人プラン、シートごとのチーム価格。各行に出典と検証日があります。',
  },
  changes: {
    en: 'Every AI price and limit change, each with its own stable URL.',
    'zh-tw': 'AI 價格與限額的每次變動，每筆都有固定網址。',
    ja: 'AI の価格と上限の変更。1件ごとに固定の URL があります。',
  },
  calculator: {
    en: 'Estimate monthly cost from API list prices.',
    'zh-tw': '依 API 牌價估算每月費用。',
    ja: 'API のリスト価格から、月額を見積もります。',
  },
} as const;

export function getPages(): Page[] {
  assertEnabledUiCatalogs();
  const all = enabled(['en', 'zh-tw', 'zh-cn', 'ja', 'th']);
  const api = apiPrices();
  const pages: Page[] = [];

  for (const s of STATIC_PAGES) {
    const locales = localesPresent(s.title, enabledLocales).filter((l) => s.description[l]);
    pages.push({
      slug: s.slug, kind: 'static', locales,
      title: (l) => exact(s.title, l, s.slug || 'home title'),
      description: (l) => exact(s.description, l, s.slug || 'home description'),
      markdown: s.body,
      ...(s.slug === '' ? { og: (l: Locale) => casesOg('home', l) } : {}),
    });
  }
  const caseLocales = enabled(['en', 'zh-tw', 'ja']);
  pages.push(
    {
      slug: 'cases', kind: 'cases', locales: caseLocales,
      title: (l) => casesText('title', l), description: (l) => casesText('description', l),
      markdown: casesMarkdown, og: (l) => casesOg('list', l), lastmod: maxDate(CASES.map((c) => ({ verified_at: c.updated }))),
    },
    ...CASES.map((c): Page => ({
      slug: `cases/${c.slug}`, kind: 'case', locales: caseLocales,
      title: (l) => inLocale(c.title, l), description: (l) => inLocale(c.description, l),
      markdown: (l) => inLocale(c.body, l), lastmod: c.updated,
      og: (l) => {
        if (l === 'zh-tw') return c.ogZh;
        if (l === 'en' || l === 'ja') return {};
        throw new Error(`missing case og for locale ${l}`);
      },
    })),
  );
  const described = (key: keyof typeof PAGE_DESC) => localesPresent(PAGE_DESC[key], enabledLocales);
  pages.push(
    {
      slug: 'radar', kind: 'radar', locales: described('radar'),
      title: (l) => ui(l).nav.radar,
      description: (l) => exact(PAGE_DESC.radar, l, 'radar description'),
      markdown: radarMarkdown, lastmod: maxDate([...api, ...plans()]),
    },
    {
      slug: 'changes', kind: 'changes', locales: described('changes'),
      title: (l) => ui(l).nav.changes,
      description: (l) => exact(PAGE_DESC.changes, l, 'changes description'),
      markdown: changesMarkdown, lastmod: maxDate(changes()),
    },
    {
      slug: 'calculator', kind: 'calculator', locales: described('calculator'),
      title: (l) => ui(l).nav.calculator,
      description: (l) => exact(PAGE_DESC.calculator, l, 'calculator description'),
      markdown: calculatorMarkdown, lastmod: maxDate(api),
    },
  );
  pages.push({
    slug: 'coffee', kind: 'coffee', locales: enabled(['en', 'zh-tw', 'ja']),
    title: coffeeTitle, description: coffeeDescription, markdown: coffeeMarkdown,
  });
  for (const c of changes()) {
    const locales = all.filter((l) => changeText(c, l));
    if (!locales.length) continue;
    pages.push({
      slug: `changes/${c.id}`, kind: 'change', locales, changeId: c.id,
      title: (l) => changeText(c, l)!.title,
      description: (l) => changeText(c, l)!.summary,
      markdown: (l) => changeMarkdown(c, l), lastmod: c.verified_at,
    });
  }
  // Insights: a locale gets the list only once it has a card; a card page exists in the locales that have it (so hreflang pairs only where both exist).
  const insightLocales = all.filter((l) => insightsFor(l).length > 0);
  if (insightLocales.length) {
    pages.push({
      slug: INSIGHTS_SECTION, kind: 'insights', locales: insightLocales,
      title: (l) => ui(l).nav.insights, description: (l) => ui(l).insights.listDescription,
      markdown: insightsMarkdown, lastmod: maxDate(loadInsights().map((c) => ({ verified_at: c.updated }))),
    });
    for (const slug of new Set(loadInsights().map((c) => c.slug))) {
      const by = (l: Locale) => insightsFor(l).find((c) => c.slug === slug);
      const locales = all.filter((l) => by(l));
      pages.push({
        slug: `${INSIGHTS_SECTION}/${slug}`, kind: 'insight', locales, insightSlug: slug,
        title: (l) => by(l)!.title, description: (l) => by(l)!.thesis,
        markdown: (l) => insightMarkdown(by(l)!, l), lastmod: locales.map((l) => by(l)!.updated).sort().at(-1),
      });
    }
  }
  return pages;
}

export interface Alternate { hreflang: string; href: string }

/** hreflang set for a page: enabled locales that have it, reciprocal by construction, plus x-default -> en. */
export function alternates(page: Page): Alternate[] {
  const out: Alternate[] = page.locales.map((l) => ({ hreflang: HREFLANG[l], href: absolute(pagePath(l, page.slug)) }));
  if (page.locales.includes('en')) out.push({ hreflang: 'x-default', href: absolute(pagePath('en', page.slug)) });
  return out;
}
