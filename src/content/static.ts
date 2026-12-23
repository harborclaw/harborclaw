import type { Locale } from '../config/site';
import { DISCLAIMER } from '../i18n/disclaimer';
import { ui } from '../i18n/ui';
import { exact } from '../lib/locale-text';
import { LEGAL_SLUGS, legalBody, legalTitle } from './legal';
import { CHIEF_OF_STAFF } from './role-chief-of-staff';

export interface StaticPage {
  slug: string;
  title: Partial<Record<Locale, string>> & { en: string };
  description: Partial<Record<Locale, string>> & { en: string };
  body: (lang: Locale) => string;
}

/** A role card exists on the site only once it has `body` (real content in both locales). Until then: no page, no nav link, no sitemap or llms.txt entry. */
const ROLES: { slug: string; en: string; 'zh-tw': string; updated?: string; description?: { en: string; 'zh-tw': string }; body?: { en: string; 'zh-tw': string } }[] = [
  { slug: 'chief-of-staff', en: 'Chief of Staff', 'zh-tw': '幕僚長', updated: CHIEF_OF_STAFF.updated, description: CHIEF_OF_STAFF.description, body: CHIEF_OF_STAFF.body },
  { slug: 'personal-social', en: 'Personal social', 'zh-tw': '個人社群' },
  { slug: 'intelligence-officer', en: 'Intelligence officer', 'zh-tw': '情報官' },
  { slug: 'legal-first-pass', en: 'Legal first-pass', 'zh-tw': '法務初審' },
  { slug: 'finance-tracking', en: 'Finance tracking', 'zh-tw': '財務追蹤' },
];
export { ROLES };
export const publishedRoles = () => ROLES.filter((r) => r.body);

const roleName = (r: (typeof ROLES)[number], lang: Locale) => exact({ en: r.en, 'zh-tw': r['zh-tw'] }, lang, r.slug);

export const STATIC_PAGES: StaticPage[] = [
  {
    slug: '',
    title: { en: 'Harborclaw', 'zh-tw': 'Harborclaw' },
    description: { en: ui('en').site.tagline, 'zh-tw': ui('zh-tw').site.tagline },
    body: (lang) => exact({
      en: `${ui(lang).site.tagline}\n\n- [Radar](/en/radar/): current API prices and consumer plans, each with a source.\n- [Changes](/en/changes/): every change has a stable URL.\n- [Calculator](/en/calculator/): estimate cost from API list prices.\n- Data is licensed CC BY 4.0 and lives under \`/data/v1/\`.`,
      'zh-tw': `${ui(lang).site.tagline}\n\n- [雷達](/zh-tw/radar/)：目前的 API 價格與個人訂閱方案，每筆都有來源。\n- [變動紀錄](/zh-tw/changes/)：每次變動都有固定網址。\n- [計算機](/zh-tw/calculator/)：依 API 牌價估算費用。\n- 資料以 CC BY 4.0 授權，位於 \`/data/v1/\`。`,
    }, lang, 'home body'),
  },
  {
    slug: 'about',
    title: { en: 'About', 'zh-tw': '關於' },
    description: { en: 'Who runs Harborclaw, and how the radar crawler behaves.', 'zh-tw': '誰在經營 Harborclaw，以及雷達爬蟲的行為。' },
    body: (lang) => exact({
      en: `${DISCLAIMER.en}\n\n## Radar crawler\n\nThe crawler's User-Agent is \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`. It reads each site's robots.txt before every fetch and skips anything disallowed. It uses ETag and If-Modified-Since to cut traffic, and fetches each source at most once a day.\n\nContact: [hello@harborclaw.ai](mailto:hello@harborclaw.ai)`,
      'zh-tw': `${DISCLAIMER['zh-tw']}\n\n## 雷達爬蟲\n\n爬蟲的 User-Agent 是 \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`。每次抓取前先讀該站的 robots.txt，被禁止就不抓；使用 ETag 與 If-Modified-Since 降低流量；每個來源每天最多抓一次。\n\n聯絡方式：[hello@harborclaw.ai](mailto:hello@harborclaw.ai)`,
    }, lang, 'about body'),
  },
  // Role cards: no page exists until a card is published with real content (see ROLES).
  ...(publishedRoles().length
    ? [{
        slug: 'roles',
        title: { en: 'Roles', 'zh-tw': '角色' },
        description: { en: 'The agent roles Lman has written up.', 'zh-tw': 'Lman 整理好的 agent 角色。' },
        body: (lang: Locale) => publishedRoles().map((r) => `- [${roleName(r, lang)}](/${lang}/roles/${r.slug}/)`).join('\n'),
      } satisfies StaticPage]
    : []),
  ...publishedRoles().map<StaticPage>((r) => ({
    slug: `roles/${r.slug}`,
    title: { en: r.en, 'zh-tw': r['zh-tw'] },
    description: {
      en: r.description?.en ?? `The ${r.en.toLowerCase()} role.`,
      'zh-tw': r.description?.['zh-tw'] ?? `「${r['zh-tw']}」角色。`,
    },
    body: (lang: Locale) => exact({ en: r.body!.en, 'zh-tw': r.body!['zh-tw'] }, lang, r.slug),
  })),
  ...LEGAL_SLUGS.map<StaticPage>((s) => ({
    slug: s,
    title: { en: legalTitle(s, 'en'), 'zh-tw': legalTitle(s, 'zh-tw') },
    description: {
      en: { terms: 'Terms of sale and use for Harborclaw.', privacy: 'Privacy policy for Harborclaw.', refund: 'Refund policy for Harborclaw.' }[s],
      'zh-tw': { terms: 'Harborclaw 服務條款。', privacy: 'Harborclaw 隱私權政策。', refund: 'Harborclaw 退款政策。' }[s],
    },
    body: (lang: Locale) => legalBody(s, lang),
  })),
];
