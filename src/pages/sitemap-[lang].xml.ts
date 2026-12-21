import type { GetStaticPaths } from 'astro';
import { enabledLocales, type Locale } from '../config/site';
import { localeSitemap } from '../lib/seo';
export const getStaticPaths = (() => enabledLocales.map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;
export const GET = ({ params }: { params: { lang: string } }) =>
  new Response(localeSitemap(params.lang as Locale), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
