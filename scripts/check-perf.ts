// Perf budget: no third-party JS; own JS on non-calculator pages <= 15 KB (inline + external, excluding JSON-LD).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The one allowed third-party script: Cloudflare Web Analytics, only present when PUBLIC_CF_WA_TOKEN is set. It is not counted in the own-JS budget. */
export const ALLOWED_THIRD_PARTY = 'https://static.cloudflareinsights.com/beacon.min.js';
export const BUDGET_BYTES = 15 * 1024;
/** The calculator page may carry its island, but not more than this. */
export const CALC_BUDGET_BYTES = 10 * 1024;
/** One subset stays under 700 KiB. The directory stays under 1 MiB, so a multi-MB CJK webfont cannot land. */
export const FONT_FILE_MAX = 700 * 1024;
export const FONT_TOTAL_MAX = 1024 * 1024;

export function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export interface PerfFinding { file: string; problem: string }

export function checkHtml(file: string, html: string, dist: string): PerfFinding[] {
  const out: PerfFinding[] = [];
  let own = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type="application\/ld\+json"/.test(attrs)) continue;
    const src = /src="([^"]+)"/.exec(attrs)?.[1];
    if (src) {
      if (src === ALLOWED_THIRD_PARTY) continue;
      if (/^(https?:)?\/\//.test(src) && !src.startsWith('/')) out.push({ file, problem: `third-party script ${src}` });
      else {
        try { own += statSync(join(dist, src.split('?')[0])).size; } catch { out.push({ file, problem: `missing script ${src}` }); }
      }
    } else own += Buffer.byteLength(m[2]);
  }
  const isCalc = /\/calculator\/index\.html$/.test(file);
  const limit = isCalc ? CALC_BUDGET_BYTES : BUDGET_BYTES;
  if (own > limit) out.push({ file, problem: `own JS ${own} B > ${limit} B` });
  return out;
}

export function checkDist(dist = 'dist'): PerfFinding[] {
  return walk(dist).filter((f) => f.endsWith('.html')).flatMap((f) => checkHtml(f.slice(dist.length), readFileSync(f, 'utf8'), dist));
}

export function checkFontBytes(files: { file: string; size: number }[]): PerfFinding[] {
  const out: PerfFinding[] = [];
  let total = 0;
  for (const f of files) {
    total += f.size;
    if (f.size > FONT_FILE_MAX) out.push({ file: f.file, problem: `font subset ${f.size} B > ${FONT_FILE_MAX} B` });
  }
  if (total > FONT_TOTAL_MAX) out.push({ file: 'assets/fonts', problem: `font subsets total ${total} B > ${FONT_TOTAL_MAX} B` });
  return out;
}

export function checkFontDir(dir = 'assets/fonts'): PerfFinding[] {
  const files = readdirSync(dir)
    .filter((n) => /\.(otf|ttf|woff2?)$/.test(n))
    .map((n) => ({ file: join(dir, n), size: statSync(join(dir, n)).size }));
  return checkFontBytes(files);
}

if (process.argv[1]?.endsWith('check-perf.ts')) {
  const f = [...checkDist(), ...checkFontDir()];
  for (const x of f) console.log(`FAIL ${x.file}: ${x.problem}`);
  console.log(f.length ? `${f.length} perf problem(s)` : 'perf budget ok');
  process.exit(f.length ? 1 : 0);
}
