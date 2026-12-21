import { Marked, type TokenizerAndRendererExtension } from 'marked';
import type { Locale } from '../config/site';
import { htmlEscape, mdText } from './escape';
import { absolute, mdPath, type Page } from './pages';

const SAFE_HREF = /^(https?:\/\/|mailto:|\/|#)/i;

/** The one inline construct the site's own templates use: `<span lang="en">...</span>` marks English text on a zh-tw page. It is parsed as its own token, so a stray `</span>` in data is just escaped text. */
const enSpan: TokenizerAndRendererExtension = {
  name: 'enSpan', level: 'inline',
  start: (src) => { const i = src.indexOf('<span lang="en">'); return i < 0 ? undefined : i; },
  tokenizer(src) {
    const m = /^<span lang="en">((?:(?!<\/span>)[\s\S])*)<\/span>/.exec(src);
    return m ? { type: 'enSpan', raw: m[0], tokens: this.lexer.inlineTokens(m[1]) } : undefined;
  },
  renderer(tok) { return `<span lang="en">${this.parser.parseInline(tok.tokens ?? [])}</span>`; },
};

const md = new Marked({
  async: false, gfm: true,
  extensions: [enSpan],
  renderer: {
    // No raw HTML ever reaches the page: every html token is shown as text.
    html: ({ text }) => htmlEscape(text),
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      if (!SAFE_HREF.test(href)) return inner;
      return `<a href="${htmlEscape(href)}"${title ? ` title="${htmlEscape(title)}"` : ''}>${inner}</a>`;
    },
    image: ({ text }) => htmlEscape(text),
  },
});

export const renderMarkdown = (src: string): string => md.parse(src, { async: false }) as string;

/** The Markdown twin of a page: an H1, the body, and a pointer back to the HTML. */
export function pageToMarkdown(page: Page, lang: Locale): string {
  const html = absolute(lang && page.slug ? `/${lang}/${page.slug}/` : `/${lang}/`);
  return `# ${mdText(page.title(lang))}\n\n${page.markdown(lang)}\n\n---\n\nHTML: ${html}\n`;
}
export { mdPath };
