import { SITE_URL, enabledLocales } from '../config/site';
import { getPages, mdPath } from '../lib/pages';
import { ui } from '../i18n/ui';
import { mdText } from '../lib/escape';

export const GET = () => {
  const lines = [
    '# Harborclaw', '', `> ${ui('en').site.tagline}`, '',
    'Data is licensed CC BY 4.0. Machine-readable files: ' + ['plans', 'api-pricing', 'changes'].map((f) => `${SITE_URL}/data/v1/${f}.json`).join(', '), '',
  ];
  for (const l of enabledLocales) {
    lines.push(`## ${l}`, '');
    for (const p of getPages().filter((p) => p.locales.includes(l)))
      lines.push(`- [${mdText(p.title(l))}](${SITE_URL}${mdPath(l, p.slug)}): ${mdText(p.description(l))}`);
    lines.push('');
  }
  lines.push(`Full text: ${SITE_URL}/llms-full.txt`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
