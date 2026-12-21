// fetch-probe: from a US-hosted runner, fetch the geo-localized consumer plan pages (only if robots.txt allows)
// and report which currency they show. Deterministic. Usage: tsx scripts/fetch/probe.ts --out probe
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { htmlToText } from '../../src/lib/extract/text';
import { RobotsGate } from './robots';
import { emptyHashes, fetchSource } from './fetcher';
import { SOURCES } from './sources';
import { readFileSync } from 'node:fs';

export interface CurrencySeen { currency: string; count: number }

const PATTERNS: [string, RegExp][] = [
  ['TWD (NT$)', /NT\$\s?\d/g], ['USD (US$)', /US\$\s?\d/g], ['USD/other ($)', /(?<![A-Za-z])\$\s?\d/g],
  ['EUR (€)', /€\s?\d|\d\s?€/g], ['GBP (£)', /£\s?\d/g], ['JPY (¥/円)', /[¥￥]\s?\d|\d\s?円/g],
];

export function currenciesSeen(text: string): CurrencySeen[] {
  // "US$" and "NT$" also contain "$": subtract so the bare-$ bucket counts only unprefixed dollar prices
  const counts = Object.fromEntries(PATTERNS.map(([k, re]) => [k, (text.match(re) ?? []).length]));
  return Object.entries(counts).filter(([, n]) => n > 0).map(([currency, count]) => ({ currency, count }));
}

export function priceSnippets(text: string, max = 12): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?:NT\$|US\$|\$|€|£)\s?\d[\d,.]*/g)) {
    out.push(text.slice(Math.max(0, m.index! - 50), m.index! + m[0].length + 30).replace(/\s+/g, ' ').trim());
    if (out.length >= max) break;
  }
  return out;
}

if (process.argv[1]?.endsWith('probe.ts')) {
  const out = process.argv[process.argv.indexOf('--out') + 1] || 'probe';
  mkdirSync(out, { recursive: true });
  const gate = new RobotsGate();
  const report: unknown[] = [];
  for (const s of SOURCES.filter((x) => x.geoLocalized)) {
    const v = await gate.check(s.url);
    if (!v.allowed) { report.push({ id: s.id, url: s.url, robots: v.reason, fetched: false }); console.log(`${s.id}: not fetched (${v.reason})`); continue; }
    const r = await fetchSource(s, gate, { outDir: out, previous: emptyHashes(), delayMs: 0 });
    if (r.status === 'error' || !r.entry) { report.push({ id: s.id, url: s.url, robots: v.reason, fetched: false, error: r.detail }); continue; }
    const text = htmlToText(readFileSync(join(out, `${s.id}.html`), 'utf8'));
    const seen = currenciesSeen(text);
    report.push({ id: s.id, url: s.url, robots: v.reason, fetched: true, http_status: r.entry.http_status, currencies_seen: seen, price_snippets: priceSnippets(text) });
    console.log(`${s.id}: ${seen.map((c) => `${c.currency} x${c.count}`).join(', ') || 'no prices'}`);
  }
  writeFileSync(join(out, 'probe-report.json'), JSON.stringify({ generated_at: new Date().toISOString(), report }, null, 2) + '\n');
}
