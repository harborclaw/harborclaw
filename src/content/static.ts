import type { Locale } from '../config/site';
import { DISCLAIMER } from '../i18n/disclaimer';
import { ui } from '../i18n/ui';

export interface StaticPage {
  slug: string;
  title: Partial<Record<Locale, string>> & { en: string };
  description: Partial<Record<Locale, string>> & { en: string };
  body: (lang: Locale) => string;
}

const ROLES: { slug: string; en: string; 'zh-tw': string }[] = [
  { slug: 'chief-of-staff', en: 'Chief of staff', 'zh-tw': '幕僚長' },
  { slug: 'personal-social', en: 'Personal social', 'zh-tw': '個人社群' },
  { slug: 'intelligence-officer', en: 'Intelligence officer', 'zh-tw': '情報官' },
  { slug: 'legal-first-pass', en: 'Legal first-pass', 'zh-tw': '法務初審' },
  { slug: 'finance-tracking', en: 'Finance tracking', 'zh-tw': '財務追蹤' },
];
export { ROLES };

const roleName = (r: (typeof ROLES)[number], lang: Locale) => (lang === 'zh-tw' ? r['zh-tw'] : r.en);

export const STATIC_PAGES: StaticPage[] = [
  {
    slug: '',
    title: { en: 'Harborclaw', 'zh-tw': 'Harborclaw' },
    description: { en: ui('en').site.tagline, 'zh-tw': ui('zh-tw').site.tagline },
    body: (lang) =>
      lang === 'zh-tw'
        ? `${ui(lang).site.tagline}\n\n- [雷達](/zh-tw/radar/)：目前的 API 價格與個人訂閱方案，每筆都有來源。\n- [變動紀錄](/zh-tw/changes/)：每次變動都有固定網址。\n- [計算機](/zh-tw/calculator/)：依 API 牌價估算費用。\n- 資料以 CC BY 4.0 授權，位於 \`/data/v1/\`。`
        : `${ui(lang).site.tagline}\n\n- [Radar](/en/radar/): current API prices and consumer plans, each with a source.\n- [Changes](/en/changes/): every change has a stable URL.\n- [Calculator](/en/calculator/): estimate cost from API list prices.\n- Data is licensed CC BY 4.0 and lives under \`/data/v1/\`.`,
  },
  {
    slug: 'about',
    title: { en: 'About', 'zh-tw': '關於' },
    description: { en: 'Who runs Harborclaw, and how the radar crawler behaves.', 'zh-tw': '誰在經營 Harborclaw，以及雷達爬蟲的行為。' },
    body: (lang) =>
      lang === 'zh-tw'
        ? `${DISCLAIMER['zh-tw']}\n\n## 雷達爬蟲\n\n爬蟲的 User-Agent 是 \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`。每次抓取前先讀該站的 robots.txt，被禁止就不抓；使用 ETag 與 If-Modified-Since 降低流量；每個來源每天最多抓一次。\n\n聯絡方式：TODO`
        : `${DISCLAIMER.en}\n\n## Radar crawler\n\nThe crawler's User-Agent is \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`. It reads each site's robots.txt before every fetch and skips anything disallowed. It uses ETag and If-Modified-Since to cut traffic, and fetches each source at most once a day.\n\nContact: TODO`,
  },
  {
    slug: 'roles',
    title: { en: 'Roles', 'zh-tw': '角色' },
    description: { en: 'The agent roles Lman is writing up.', 'zh-tw': 'Lman 正在整理的 agent 角色。' },
    body: (lang) =>
      `${ROLES.map((r) => `- [${roleName(r, lang)}](/${lang}/roles/${r.slug}/)`).join('\n')}\n\n${ui(lang).rolesStub}`,
  },
  ...ROLES.map<StaticPage>((r) => ({
    slug: `roles/${r.slug}`,
    title: { en: r.en, 'zh-tw': r['zh-tw'] },
    description: { en: `Stub page for the ${r.en.toLowerCase()} role.`, 'zh-tw': `「${r['zh-tw']}」角色的空殼頁面。` },
    body: (lang: Locale) => ui(lang).rolesStub,
  })),
  {
    slug: 'coffee',
    title: { en: 'Coffee', 'zh-tw': '咖啡' },
    description: { en: 'Placeholder for the coffee page.', 'zh-tw': '咖啡頁的佔位頁面。' },
    body: (lang) => ui(lang).coffeeStub,
  },
  ...(['terms', 'privacy', 'refund'] as const).map<StaticPage>((s) => ({
    slug: s,
    title: {
      en: { terms: 'Terms', privacy: 'Privacy', refund: 'Refund' }[s],
      'zh-tw': { terms: '服務條款', privacy: '隱私權政策', refund: '退款政策' }[s],
    },
    description: { en: `Placeholder for ${s}.`, 'zh-tw': `${{ terms: '服務條款', privacy: '隱私權政策', refund: '退款政策' }[s]}的佔位頁面。` },
    body: (lang: Locale) => ui(lang).legalStub,
  })),
];
