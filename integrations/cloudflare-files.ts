import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import type { AstroIntegration } from 'astro';
import { SITE_INDEXABLE, defaultLocale } from '../src/config/site';
import { assertLaunchGate } from '../src/lib/launch-gate';

/** Cloudflare Workers Static Assets supports `_redirects` and `_headers` (verified in the Cloudflare docs, 2026-12-21). */
/** Section addresses people type or link without a locale (the crawler's User-Agent points at /about). */
export const SHORT_URLS = ['about', 'coffee', 'radar', 'changes', 'calculator', 'roles', 'notes', 'cases', 'terms', 'privacy', 'refund'] as const;

export function redirectsFile(): string {
  const short = SHORT_URLS.flatMap((s) => [`/${s} /${defaultLocale}/${s}/ 301`, `/${s}/ /${defaultLocale}/${s}/ 301`]);
  return ['# Root and short addresses go to the default locale. No IP or Accept-Language based redirect, ever.', `/ /${defaultLocale}/ 301`, ...short, ''].join('\n');
}

export function headersFile(indexable: boolean): string {
  const lines = [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: strict-origin-when-cross-origin',
  ];
  if (!indexable) lines.push('  X-Robots-Tag: noindex');
  lines.push('', '/data/*', '  Access-Control-Allow-Origin: *', '');
  return lines.join('\n');
}

export default function cloudflareFiles(): AstroIntegration {
  return {
    name: 'harborclaw-cloudflare-files',
    hooks: {
      // L2 launch gate: with SITE_INDEXABLE=true the build fails unless every coffee checkout is a Polar URL with a product id.
      'astro:build:start': () => {
        assertLaunchGate(SITE_INDEXABLE, JSON.parse(readFileSync(join(process.cwd(), 'data/coffee.json'), 'utf8')).tiers);
      },
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        writeFileSync(join(out, '_redirects'), redirectsFile());
        writeFileSync(join(out, '_headers'), headersFile(SITE_INDEXABLE));
      },
    },
  };
}
