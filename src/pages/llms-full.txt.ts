import { enabledLocales } from '../config/site';
import { pageToMarkdown } from '../lib/md';
import { getPages } from '../lib/pages';

export const GET = () => {
  const parts: string[] = [];
  for (const l of enabledLocales) for (const p of getPages().filter((p) => p.locales.includes(l))) parts.push(pageToMarkdown(p, l));
  return new Response(parts.join('\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
