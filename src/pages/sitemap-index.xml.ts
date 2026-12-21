import { sitemapIndex } from '../lib/seo';
export const GET = () => new Response(sitemapIndex(), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
