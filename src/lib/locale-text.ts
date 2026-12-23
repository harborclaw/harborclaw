import type { Locale } from '../config/site';

/** Locale lookup that never falls back to English. A missing key throws. */
export function exact<T>(table: Partial<Record<Locale, T>>, lang: Locale, what: string): T {
  if (!Object.prototype.hasOwnProperty.call(table, lang) || table[lang] === undefined) {
    throw new Error(`missing ${what} for locale ${lang}`);
  }
  return table[lang] as T;
}

/** Enabled locales that actually have a translation. No page, hreflang, or sitemap entry without one. */
export function localesPresent<T>(table: Partial<Record<Locale, T>>, enabled: readonly Locale[]): Locale[] {
  return enabled.filter((lang) => table[lang] !== undefined && table[lang] !== '');
}

/** Catalog shape must match the English catalog. A missing or extra key fails the build. */
export function assertSameKeys(en: unknown, catalog: unknown, path: string): void {
  const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (obj(en) && obj(catalog)) {
    const a = Object.keys(en).sort();
    const b = Object.keys(catalog).sort();
    if (a.join('\0') !== b.join('\0')) {
      throw new Error(`locale catalog keys differ at ${path}: [${b.join(', ')}] vs en [${a.join(', ')}]`);
    }
    for (const key of a) assertSameKeys(en[key], catalog[key], `${path}.${key}`);
    return;
  }
  if (typeof en !== typeof catalog) throw new Error(`locale catalog type differs at ${path}`);
}
