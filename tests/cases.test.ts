import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES, EVIDENCE_LABELS, casesMarkdown } from '../src/content/cases';
import { RADAR_CASE } from '../src/content/case-harborclaw-radar';
import { CHIEF_OF_STAFF } from '../src/content/role-chief-of-staff';
import { calcText } from '../src/i18n/calc';
import { PRESETS, quoteCost } from '../src/lib/calc';
import { modelOptions } from '../src/lib/calc-data';
import { apiPrices, plans } from '../src/lib/data';
import { CLAUDE_ARGS } from '../src/lib/extract/adapters/cli-claude';
import { SYSTEM_PROMPT } from '../src/lib/extract/prompt';

const read = (f: string) => readFileSync(f, 'utf8');
const LOCALES = ['en', 'zh-tw', 'ja'] as const;
const ROLE_LOCALES = ['en', 'zh-tw'] as const;
const run = JSON.parse(read('eval/results/2026-12-21-cli-claude-claude-haiku-5-5.json'));
const n = (x: number) => x.toLocaleString('en-US');

describe('the radar case: figures match their sources', () => {
  const { totals, accuracy } = run;
  const price = (id: string) => apiPrices().find((r) => r.id === id)!.price;
  const inUsd = (totals.input_tokens * price('anthropic-claude-haiku-5-5-lte100k-input')) / 1e6;
  const outUsd = (totals.output_tokens * price('anthropic-claude-haiku-5-5-lte100k-output')) / 1e6;

  it.each(LOCALES)('%s: usage, cost and score come from the result file and the price data', (l) => {
    const t = RADAR_CASE.body[l];
    expect(accuracy.overall).toMatchObject({ n: 20, correct: 20 });
    for (const s of [n(totals.input_tokens), n(totals.output_tokens), String(totals.wall_s), `US$${totals.reported_cost_usd.toFixed(4)}`, '20/20', '19/20']) expect(t).toContain(s);
    for (const x of [inUsd, outUsd, inUsd + outUsd]) expect(t).toContain(`US$${x.toFixed(4)}`);
    expect(t).toContain(`US$${((inUsd + outUsd) * 30).toFixed(2)}`);
    expect(t).toContain(`US$${(totals.reported_cost_usd * 30).toFixed(2)}`);
    expect(RADAR_CASE.card[l].cost.value).toBe(`US$${((inUsd + outUsd) * 30).toFixed(2)}`);
  });
  it('the cache-write explanation really does close the gap', () => {
    const asWrite = (totals.input_tokens * price('anthropic-claude-haiku-5-5-lte100k-cache-write-1h')) / 1e6 + outUsd;
    expect(Math.abs(asWrite - totals.reported_cost_usd)).toBeLessThan(0.00001);
  });
  it.each(LOCALES)('%s: the calculator returns the promised figure for the inputs the page tells the reader to type', (l) => {
    const inCall = Math.round(totals.input_tokens / totals.calls), outCall = Math.round(totals.output_tokens / totals.calls);
    expect(RADAR_CASE.body[l]).toContain(n(inCall));
    expect(RADAR_CASE.body[l]).toContain(n(outCall));
    const haiku = modelOptions().find((m) => m.id === 'anthropic-claude-haiku-5-5')!;
    const q = quoteCost(haiku, { callsPerDay: totals.calls, inputPerCall: inCall, outputPerCall: outCall, days: 30, cacheShare: 0, batchShare: 0 });
    expect(q.listUsd.toFixed(2)).toBe('0.73');
  });
  it('coverage statement matches the data', () => {
    const api = apiPrices();
    expect(new Set(api.map((r) => r.vendor)).size).toBe(5);
    expect(new Set(api.map((r) => r.model)).size).toBe(12);
    expect([...new Set(plans().filter((p) => p.segment !== 'team').map((p) => p.vendor))]).toEqual(['Anthropic']);
  });
  it('says the operating cost is not recorded', () => {
    expect(RADAR_CASE.body.en).toContain('The real operating cost is not recorded.');
    expect(RADAR_CASE.body['zh-tw']).toContain('實際營運花費未記錄。');
    expect(RADAR_CASE.body.ja).toContain('実際の運用コストは記録していない');
  });
  it.each(LOCALES)('%s: the copyable blocks match the code that runs', (l) => {
    const t = RADAR_CASE.body[l];
    for (const line of SYSTEM_PROMPT.split(/(?<=JSON\.|inside it\.|code fence\.) /)) expect(t).toContain(line);
    for (const a of CLAUDE_ARGS('claude-haiku-5-5').filter((x) => x.startsWith('-'))) expect(t).toContain(a);
  });
  it.each(LOCALES)('%s: eight sections in order, and every evidence label is used and explained', (l) => {
    const t = RADAR_CASE.body[l];
    expect([...t.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const k of EVIDENCE_LABELS) expect(t).toContain(`| \`${k}\` |`);
    for (const m of t.matchAll(/https:\/\/github\.com\/harborclaw\/harborclaw\/blob\/main\/([^)]+)\)/g)) expect(existsSync(m[1]), m[1]).toBe(true);
  });
});

describe('built case pages', () => {
  it.each(LOCALES)('%s: list, article, nav link, home link, sitemap, llms.txt, twin and JSON-LD', (l) => {
    const url = `/${l}/cases/${RADAR_CASE.slug}/`;
    const page = read(join('dist', url, 'index.html'));
    const list = read(`dist/${l}/cases/index.html`);
    const home = read(`dist/${l}/index.html`);
    expect(list).toContain(`href="${url}"`);
    expect(home).toMatch(new RegExp(`class="btn-primary" href="${url}"`));
    expect(home).toMatch(new RegExp(`class="btn-secondary" href="/${l}/calculator/"`));
    expect(home).toContain(`href="/${l}/cases/"`);
    expect(read(`dist/sitemap-${l}.xml`)).toContain(url);
    expect(read('dist/llms.txt')).toContain(`/${l}/cases/${RADAR_CASE.slug}.md`);
    expect(read(`dist/${l}/cases/${RADAR_CASE.slug}.md`)).toContain('`REPORTED`');
    expect(page).toContain('<span class="ev ev-reported">REPORTED</span>');
    expect(page).not.toMatch(/<code>(REPORTED|CALCULATED|REPRODUCED|INFERRED)<\/code>/);
    const ld = (h: string) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld(page)[0]).toMatchObject({ '@type': 'Article', headline: RADAR_CASE.title[l], datePublished: RADAR_CASE.published, dateModified: RADAR_CASE.updated, author: { '@id': 'https://harborclaw.ai/#lman-chu' } });
    expect(ld(list)[0]).toMatchObject({ '@type': 'ItemList', numberOfItems: CASES.length });
    expect(casesMarkdown(l)).toContain(url);
  });
  it('home leads with the promise', () => {
    expect(read('dist/en/index.html')).toContain('<h1>Agent builds, taken apart: what it costs, where it breaks, what to copy.</h1>');
    expect(read('dist/zh-tw/index.html')).toContain('<h1>拆開真實的 AI agent：花多少錢、會在哪裡壞、哪些可以直接拿來用。</h1>');
    expect(read('dist/ja/index.html')).toContain('<h1>エージェントの作りを分解する。いくらかかるか、どこで壊れるか、何を持って帰れるか。</h1>');
    expect(read('dist/zh-tw/index.html')).not.toContain('即時牌價');
  });
});

describe('role card and calculator agree', () => {
  it.each(ROLE_LOCALES)('%s: names all six scenarios as the calculator prints them, and no retired one', (l) => {
    const names = calcText(l).presetNames, body = CHIEF_OF_STAFF.body[l];
    for (const p of PRESETS) expect(body).toContain(names[p.id]);
    for (const old of ['light-chat', 'heavy-research']) expect(body).not.toContain(names[old]);
  });
});
