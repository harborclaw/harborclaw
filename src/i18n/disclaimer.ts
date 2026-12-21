import type { Locale } from '../config/site';

/** Decided by Lman on 2026-12-21. Exact text; the test checks it character for character. */
export const DISCLAIMER: Partial<Record<Locale, string>> = {
  en: 'An independent sole-proprietor project by Lman Chu, unrelated to IrisGo.',
  'zh-tw': 'Lman Chu 獨資專案，與 IrisGo 無關',
};
