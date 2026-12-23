import type { Locale } from '../config/site';
import { ui } from '../i18n/ui';
import { exact } from '../lib/locale-text';
import { aboutBody } from './about';
import { homeMarkdown } from './home';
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

/** A locale gets the Roles nav item only when that locale has a roles page. ja has no role translations. */
export function hasRoles(lang: Locale): boolean {
  return STATIC_PAGES.some((s) => s.slug === 'roles' && Boolean(s.title[lang]));
}

const roleName = (r: (typeof ROLES)[number], lang: Locale) => exact({ en: r.en, 'zh-tw': r['zh-tw'] }, lang, r.slug);

export const STATIC_PAGES: StaticPage[] = [
  {
    slug: '',
    title: { en: 'Harborclaw', 'zh-tw': 'Harborclaw', ja: 'Harborclaw' },
    description: { en: ui('en').site.tagline, 'zh-tw': ui('zh-tw').site.tagline, ja: ui('ja').site.tagline },
    body: homeMarkdown,
  },
  {
    slug: 'about',
    title: { en: 'About', 'zh-tw': '關於', ja: '概要' },
    description: { en: 'Who runs Harborclaw, what the AI agents do, and what stays with a person.', 'zh-tw': '誰在經營 Harborclaw、AI agent 負責什麼、哪些事一定由人決定。', ja: 'Harborclaw を誰が運営し、AI エージェントが何をし、人が決めることは何か。' },
    body: aboutBody,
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
