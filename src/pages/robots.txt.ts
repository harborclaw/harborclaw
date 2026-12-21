import { SITE_INDEXABLE } from '../config/site';
import { robotsTxt } from '../lib/seo';
export const GET = () => new Response(robotsTxt(SITE_INDEXABLE), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
