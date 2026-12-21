/**
 * Data strings (vendor, model, tier, title, summary ...) can come from LLM extraction of vendor pages, so they are
 * untrusted. Everything that goes into generated Markdown passes through `mdText` / `mdUrl`, and `renderMarkdown`
 * additionally refuses raw HTML and unsafe URLs, so a poisoned string cannot become markup in the HTML or in the twin.
 */

/** Escapes a data string for use as Markdown text (also inside table cells, link text and list items). */
export function mdText(s: unknown): string {
  return String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([\\`*_[\]|~])/g, '\\$1')
    .trim();
}

/** A data URL for Markdown link destinations: http(s) only, with characters that end or break a destination percent-encoded. Anything else becomes ''. */
export function mdUrl(u: unknown): string {
  const s = String(u ?? '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(s)) return '';
  return s.replace(/[()<>"'`\\|]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
}

/** `[label](url)` when the URL is safe, otherwise just the escaped label. */
export const mdLink = (label: unknown, url: unknown): string => {
  const href = mdUrl(url);
  return href ? `[${mdText(label)}](${href})` : mdText(label);
};

export const htmlEscape = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
