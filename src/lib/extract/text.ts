import { createHash } from 'node:crypto';

export const sha256 = (s: string | Buffer): string => createHash('sha256').update(s).digest('hex');

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Deterministic HTML -> readable text. Drops script/style/svg/template blocks, tags and comments. */
export function htmlToText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|section|br)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
      return ENT[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t\f\v ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Normalised text used for change detection and as LLM input. */
export function normalizeBody(body: string, format: 'markdown' | 'html'): string {
  return format === 'html' ? htmlToText(body) : body.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
}

const PRICE_LINE = /NT\$|US\$|[$€£¥]\s?\d|\d\s?(?:円|元)|\b\d[\d,.]*\s*(?:\/|per)\s*(?:month|mo|year|yr|seat)/i;

/**
 * What change detection hashes. Markdown API docs: the whole text. HTML marketing pages: only the lines that carry a price,
 * because the rest (nav variants, A/B copy) changes between two fetches minutes apart.
 */
export function contentForHash(body: string, format: 'markdown' | 'html'): string {
  const text = normalizeBody(body, format);
  if (format === 'markdown') return text;
  const lines = text.split('\n').filter((l) => PRICE_LINE.test(l));
  return lines.length ? lines.join('\n') : text;
}
