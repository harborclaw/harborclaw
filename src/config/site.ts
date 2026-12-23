/**
 * Site-wide config. Changing SITE_URL (domain switch) or SITE_INDEXABLE is an L2 decision (Lman only).
 */
export const ALL_LOCALES = ['en', 'zh-tw', 'zh-cn', 'ja', 'th'] as const;
export type Locale = (typeof ALL_LOCALES)[number];

/** Only these locales are built. Disabled locales produce no pages, hreflang or sitemap entries. */
export const enabledLocales: readonly Locale[] = ['en', 'zh-tw', 'ja'];
export const defaultLocale: Locale = 'en';

/** URL path segment -> hreflang value */
export const HREFLANG: Record<Locale, string> = {
  en: 'en',
  'zh-tw': 'zh-TW',
  'zh-cn': 'zh-CN',
  ja: 'ja',
  th: 'th',
};

/** URL path segment -> key used in weekly report `traffic.sessions_by_locale` */
export const REPORT_LOCALE_KEY: Record<Locale, string> = {
  en: 'en',
  'zh-tw': 'zh-Hant',
  'zh-cn': 'zh-Hans',
  ja: 'ja',
  th: 'th',
};

export const LOCALE_LABEL: Record<Locale, string> = {
  en: 'English',
  'zh-tw': '繁體中文',
  'zh-cn': '简体中文',
  ja: '日本語',
  th: 'ไทย',
};

export const SITE_URL = (process.env.SITE_URL ?? 'https://harborclaw.ai').replace(/\/$/, '');

/** Preview safety: default false. Flipping to true is an L2 decision (Lman only). */
export const SITE_INDEXABLE = process.env.SITE_INDEXABLE === 'true';

export const SITE_NAME = 'Harborclaw';
export const REPO_URL = 'https://github.com/harborclaw/harborclaw';
export const DATA_LICENSE = 'CC-BY-4.0';
export const DATA_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const DATA_VERSION = 'v1';
