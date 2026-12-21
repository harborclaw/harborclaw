import { marked } from 'marked';
import type { Locale } from '../config/site';
import { absolute, mdPath, type Page } from './pages';

export const renderMarkdown = (md: string): string => marked.parse(md, { async: false, gfm: true }) as string;

/** The Markdown twin of a page: an H1, the body, and a pointer back to the HTML. */
export function pageToMarkdown(page: Page, lang: Locale): string {
  const html = absolute(lang && page.slug ? `/${lang}/${page.slug}/` : `/${lang}/`);
  return `# ${page.title(lang)}\n\n${page.markdown(lang)}\n\n---\n\nHTML: ${html}\n`;
}
export { mdPath };
