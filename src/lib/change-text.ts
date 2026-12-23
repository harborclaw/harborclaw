import type { Locale } from '../config/site';
import type { Change } from './data';

/**
 * Text this locale actually has. English uses the canonical record.
 * Any other locale returns only its own i18n block, never the English title.
 */
export function changeOwnText(c: Change, lang: Locale): { title: string; summary: string } | undefined {
  if (lang === 'en') return { title: c.title, summary: c.summary };
  const own = c.i18n?.[lang];
  if (!own?.title || !own.summary) return undefined;
  return own;
}
