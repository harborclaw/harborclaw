import type { GetStaticPaths } from 'astro';
import { LOCALE_LABEL, type Locale } from '../../config/site';
import { getPages } from '../../lib/pages';
import { renderOg } from '../../lib/og';

export const getStaticPaths = (() =>
  getPages().flatMap((p) => p.locales.map((l) => ({ params: { ogpath: p.slug ? `${l}/${p.slug}` : l }, props: { slug: p.slug, lang: l } })))
) satisfies GetStaticPaths;

export const GET = async ({ props }: { props: { slug: string; lang: Locale } }) => {
  const page = getPages().find((p) => p.slug === props.slug)!;
  const og = page.og?.(props.lang) ?? {};
  const png = await renderOg({ lang: props.lang, title: og.title ?? page.title(props.lang), subtitle: og.subtitle ?? page.description(props.lang), badge: LOCALE_LABEL[props.lang] });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
