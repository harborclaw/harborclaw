import type { GetStaticPaths } from 'astro';
import type { Locale } from '../config/site';
import { pageToMarkdown } from '../lib/md';
import { getPages } from '../lib/pages';

export const getStaticPaths = (() =>
  getPages().flatMap((p) => p.locales.map((l) => ({ params: { mdpath: p.slug ? `${l}/${p.slug}` : l }, props: { slug: p.slug, lang: l } })))
) satisfies GetStaticPaths;

export const GET = ({ props }: { props: { slug: string; lang: Locale } }) => {
  const page = getPages().find((p) => p.slug === props.slug)!;
  return new Response(pageToMarkdown(page, props.lang), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
