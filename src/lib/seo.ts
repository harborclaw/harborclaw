import { SITE_INDEXABLE, SITE_URL, enabledLocales, HREFLANG, type Locale } from '../config/site';
import { absolute, alternates, getPages, pagePath, type Page } from './pages';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function localeSitemap(lang: Locale): string {
  const pages = getPages().filter((p) => p.locales.includes(lang));
  const urls = pages.map((p: Page) => {
    const alts = alternates(p).map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}"/>`).join('\n');
    return `  <url>\n    <loc>${esc(absolute(pagePath(lang, p.slug)))}</loc>\n${p.lastmod ? `    <lastmod>${p.lastmod}</lastmod>\n` : ''}${alts}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

export function sitemapIndex(): string {
  const items = enabledLocales.map((l) => {
    const last = getPages().filter((p) => p.locales.includes(l) && p.lastmod).map((p) => p.lastmod!).sort().at(-1);
    return `  <sitemap>\n    <loc>${SITE_URL}/sitemap-${l}.xml</loc>\n${last ? `    <lastmod>${last}</lastmod>\n` : ''}  </sitemap>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`;
}

/**
 * AI training crawlers (robots.txt product tokens). Sources: docs/legal-sources.md, "robots.txt training crawlers".
 * Search and user-triggered agents (Googlebot, bingbot, OAI-SearchBot, Claude-SearchBot, ChatGPT-User ...) are not listed.
 */
export const TRAINING_CRAWLERS = [
  'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'Meta-ExternalAgent', 'FacebookBot', 'Amazonbot',
] as const;

/**
 * indexable (L2, Lman's choice): everything is open, as before.
 * not indexable (preview): ordinary crawlers stay allowed so they can read the noindex header and meta; training crawlers are disallowed.
 */
export function robotsTxt(indexable: boolean = SITE_INDEXABLE): string {
  const sitemap = `Sitemap: ${SITE_URL}/sitemap-index.xml\n`;
  if (indexable) return `# Harborclaw allows all crawlers: Search, Agent and Training.\nUser-agent: *\nAllow: /\n\n${sitemap}`;
  const training = TRAINING_CRAWLERS.map((ua) => `User-agent: ${ua}`).join('\n');
  return `# Preview: noindex is sent as a header and a meta tag, so ordinary crawlers must be able to fetch pages and see it.\n# AI training crawlers are disallowed.\nUser-agent: *\nAllow: /\n\n${training}\nDisallow: /\n\n${sitemap}`;
}

export function atomFeed(lang: Locale, entries: { id: string; title: string; summary: string; updated: string; url: string }[]): string {
  const updated = entries.map((e) => e.updated).sort().at(-1) ?? '1970-01-01';
  const items = entries.map((e) => `  <entry>\n    <id>${esc(e.url)}</id>\n    <title>${esc(e.title)}</title>\n    <updated>${e.updated}T00:00:00Z</updated>\n    <link rel="alternate" href="${esc(e.url)}"/>\n    <summary>${esc(e.summary)}</summary>\n  </entry>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${HREFLANG[lang]}">\n  <id>${SITE_URL}/${lang}/changes/</id>\n  <title>Harborclaw changes</title>\n  <updated>${updated}T00:00:00Z</updated>\n  <link rel="self" href="${SITE_URL}/${lang}/changes/feed.xml"/>\n  <link rel="alternate" href="${SITE_URL}/${lang}/changes/"/>\n${items.join('\n')}\n</feed>\n`;
}
