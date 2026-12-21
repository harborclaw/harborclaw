import type { GetStaticPaths } from 'astro';
import { enabledLocales, type Locale } from '../../../config/site';
import { changes } from '../../../lib/data';
import { absolute, pagePath } from '../../../lib/pages';
import { atomFeed } from '../../../lib/seo';

export const getStaticPaths = (() => enabledLocales.map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;

export const GET = ({ params }: { params: { lang: string } }) => {
  const lang = params.lang as Locale;
  const entries = changes()
    .map((c) => ({ c, t: c.i18n?.[lang] ?? (lang === 'en' ? { title: c.title, summary: c.summary } : undefined) }))
    .filter((x) => x.t)
    .map(({ c, t }) => ({ id: c.id, title: t!.title, summary: t!.summary, updated: c.verified_at, url: absolute(pagePath(lang, `changes/${c.id}`)) }));
  return new Response(atomFeed(lang, entries), { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
