import { SITE_URL, enabledLocales, HREFLANG, type Locale } from '../config/site';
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

export function robotsTxt(): string {
  return `# Harborclaw allows all crawlers: Search, Agent and Training.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`;
}

export function atomFeed(lang: Locale, entries: { id: string; title: string; summary: string; updated: string; url: string }[]): string {
  const updated = entries.map((e) => e.updated).sort().at(-1) ?? '1970-01-01';
  const items = entries.map((e) => `  <entry>\n    <id>${esc(e.url)}</id>\n    <title>${esc(e.title)}</title>\n    <updated>${e.updated}T00:00:00Z</updated>\n    <link rel="alternate" href="${esc(e.url)}"/>\n    <summary>${esc(e.summary)}</summary>\n  </entry>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${HREFLANG[lang]}">\n  <id>${SITE_URL}/${lang}/changes/</id>\n  <title>Harborclaw changes</title>\n  <updated>${updated}T00:00:00Z</updated>\n  <link rel="self" href="${SITE_URL}/${lang}/changes/feed.xml"/>\n  <link rel="alternate" href="${SITE_URL}/${lang}/changes/"/>\n${items.join('\n')}\n</feed>\n`;
}
