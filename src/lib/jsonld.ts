import { DATA_LICENSE_URL, DATA_VERSION, SITE_NAME, SITE_URL, enabledLocales, HREFLANG, type Locale } from '../config/site';
import { exact } from './locale-text';

const CTX = 'https://schema.org';
const PERSON_ID = `${SITE_URL}/#lman-chu`;
const SITE_ID = `${SITE_URL}/#website`;

export function webSite(lang: Locale, description: string) {
  return {
    '@context': CTX, '@type': 'WebSite', '@id': SITE_ID, name: SITE_NAME, url: `${SITE_URL}/${lang}/`,
    description, inLanguage: HREFLANG[lang], author: { '@id': PERSON_ID },
    availableLanguage: enabledLocales.map((l) => HREFLANG[l]),
  };
}

export function person(lang: Locale) {
  return {
    '@context': CTX, '@type': 'Person', '@id': PERSON_ID, name: 'Lman Chu',
    jobTitle: exact({ en: 'Co-founder and COO', 'zh-tw': '共同創辦人暨營運長', ja: '共同創業者 兼 COO' }, lang, 'job title'),
    url: `${SITE_URL}/${lang}/about/`,
    sameAs: ['https://lmanchu.github.io/'],
  };
}

/** Radar data set. `dateModified` is the latest verified_at in the data. */
export function dataset(lang: Locale, o: { name: string; description: string; dateModified?: string; files: string[] }) {
  return {
    '@context': CTX, '@type': 'Dataset', name: o.name, description: o.description,
    url: `${SITE_URL}/${lang}/radar/`, inLanguage: HREFLANG[lang],
    license: DATA_LICENSE_URL, isAccessibleForFree: true,
    creator: { '@id': PERSON_ID }, ...(o.dateModified ? { dateModified: o.dateModified } : {}),
    distribution: o.files.map((f) => ({
      '@type': 'DataDownload', encodingFormat: 'application/json',
      contentUrl: `${SITE_URL}/data/${DATA_VERSION}/${f}.json`,
    })),
  };
}

export function softwareApplication(lang: Locale, o: { name: string; description: string }) {
  return {
    '@context': CTX, '@type': 'SoftwareApplication', name: o.name, description: o.description,
    applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)',
    url: `${SITE_URL}/${lang}/calculator/`, inLanguage: HREFLANG[lang],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@id': PERSON_ID },
  };
}

/** Only for genuine Q&A sections. Throws on an empty list so it cannot be used as decoration. */
export function faqPage(items: { question: string; answer: string }[]) {
  if (!items.length) throw new Error('faqPage needs at least one genuine Q&A item');
  return {
    '@context': CTX, '@type': 'FAQPage',
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.question, acceptedAnswer: { '@type': 'Answer', text: i.answer } })),
  };
}

/** Serialize for a <script type="application/ld+json"> tag (escape `<` so content cannot close the tag). */
export const serialize = (o: unknown): string => JSON.stringify(o).replace(/</g, '\\u003c');

const insightUrl = (lang: Locale, section: string, slug: string) => `${SITE_URL}/${lang}/${section}/${slug}/`;
const article = (lang: Locale, section: string, c: { slug: string; title: string; thesis: string; source_url: string; updated: string }) => ({
  '@type': 'Article', headline: c.title, description: c.thesis, url: insightUrl(lang, section, c.slug),
  mainEntityOfPage: insightUrl(lang, section, c.slug), inLanguage: HREFLANG[lang], dateModified: c.updated,
  author: { '@id': PERSON_ID }, isBasedOn: c.source_url,
});

/** One insights card: an Article by the site Person, based on the full article on lmanchu.github.io. */
export function insightArticle(lang: Locale, section: string, c: Parameters<typeof article>[2]) {
  return { '@context': CTX, ...article(lang, section, c) };
}

export interface RoleCardRef { slug: string; title: string; description: string; updated: string }

const roleUrl = (lang: Locale, slug: string) => `${SITE_URL}/${lang}/roles/${slug}/`;

const roleArticleNode = (lang: Locale, c: RoleCardRef) => ({
  '@type': 'Article', headline: c.title, description: c.description, url: roleUrl(lang, c.slug),
  mainEntityOfPage: roleUrl(lang, c.slug), inLanguage: HREFLANG[lang], dateModified: c.updated,
  author: { '@id': PERSON_ID },
});

/** One published role card. Unpublished roles are not passed in. */
export function roleArticle(lang: Locale, c: RoleCardRef) {
  return { '@context': CTX, ...roleArticleNode(lang, c) };
}

/** The roles index. `cards` must be the published set only. */
export function rolesList(lang: Locale, name: string, cards: RoleCardRef[]) {
  return {
    '@context': CTX, '@type': 'ItemList', name, url: `${SITE_URL}/${lang}/roles/`, inLanguage: HREFLANG[lang],
    numberOfItems: cards.length,
    itemListElement: cards.map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: roleArticleNode(lang, c) })),
  };
}

/** The insights list: an ItemList of Article. */
export function insightsList(lang: Locale, section: string, name: string, cards: Parameters<typeof article>[2][]) {
  return {
    '@context': CTX, '@type': 'ItemList', name, url: `${SITE_URL}/${lang}/${section}/`, inLanguage: HREFLANG[lang],
    numberOfItems: cards.length,
    itemListElement: cards.map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: article(lang, section, c) })),
  };
}

export interface CaseRef { slug: string; title: string; description: string; published: string; updated: string }

const caseNode = (lang: Locale, c: CaseRef) => {
  const url = `${SITE_URL}/${lang}/cases/${c.slug}/`;
  return {
    '@type': 'Article', headline: c.title, description: c.description, url, mainEntityOfPage: url, inLanguage: HREFLANG[lang],
    datePublished: c.published, dateModified: c.updated, isAccessibleForFree: true, author: { '@id': PERSON_ID },
  };
};

/** One published case. */
export const caseArticle = (lang: Locale, c: CaseRef) => ({ '@context': CTX, ...caseNode(lang, c) });

/** The case index: an ItemList of Article. */
export const casesList = (lang: Locale, name: string, cases: CaseRef[]) => ({
  '@context': CTX, '@type': 'ItemList', name, url: `${SITE_URL}/${lang}/cases/`, inLanguage: HREFLANG[lang],
  numberOfItems: cases.length,
  itemListElement: cases.map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: caseNode(lang, c) })),
});
