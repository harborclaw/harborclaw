import { DATA_LICENSE_URL, DATA_VERSION, SITE_NAME, SITE_URL, enabledLocales, HREFLANG, type Locale } from '../config/site';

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
    jobTitle: lang === 'zh-tw' ? '共同創辦人暨營運長' : 'Co-founder and COO',
    worksFor: { '@type': 'Organization', name: 'IrisGo.AI' },
    url: `${SITE_URL}/${lang}/about/`,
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
