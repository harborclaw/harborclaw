import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES, EVIDENCE_LABELS, casesMarkdown } from '../src/content/cases';
import { NG_CASE } from '../src/content/case-andrew-ng-four-patterns';
import { RESEARCH_CASE } from '../src/content/case-anthropic-multi-agent-research';
import { BUZZ_CASE } from '../src/content/case-block-buzz-healer';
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

describe('the Buzz Healer case: the band matches the calculator', () => {
  const lean = { callsPerDay: 5, inputPerCall: 78_667, outputPerCall: 5_800, days: 30, cacheShare: 0, batchShare: 0 };
  const heavy = { callsPerDay: 50, inputPerCall: 88_000, outputPerCall: 2_640, days: 30, cacheShare: 0, batchShare: 0 };
  const ids = [
    'anthropic-claude-fable-5-2', 'openai-gpt-6-3-astra',
    'anthropic-claude-opus-5-5', 'google-gemini-4-carbon',
    'anthropic-claude-sonnet-5-5', 'openai-gpt-6-2-sol',
    'xai-grok-4-7',
    'google-gemini-3-8-flash-from-2027-01-01', 'openai-gpt-6-1-terra',
    'google-gemini-3-8-flash-to-2026-12-31',
    'deepseek-flash-peak', 'deepseek-flash-offpeak',
    'anthropic-claude-haiku-5-5', 'openai-gpt-6-luna',
  ];
  const opt = (id: string) => modelOptions().find((m) => m.id === id)!;

  it('typed calls stay on the short-context tier', () => {
    for (const id of ids) {
      expect(quoteCost(opt(id), lean).tierApplied, id).toBe(false);
      expect(quoteCost(opt(id), heavy).tierApplied, id).toBe(false);
    }
  });

  it.each(LOCALES)('%s: dollars, inputs, source and the eight sections', (l) => {
    const t = BUZZ_CASE.body[l];
    expect([...t.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const k of EVIDENCE_LABELS) expect(t).toContain(`| \`${k}\` |`);
    for (const id of ids) {
      expect(t).toContain(`US$${quoteCost(opt(id), lean).listUsd.toFixed(2)}`);
      expect(t).toContain(`US$${quoteCost(opt(id), heavy).listUsd.toFixed(2)}`);
    }
    for (const s of [n(5 * 78_667 * 30), n(5 * 5_800 * 30), n(50 * 88_000 * 30), n(50 * 2_640 * 30), n(11_800_000), '78,667', '88,000', '5,800', '2,640']) expect(t).toContain(s);
    expect(t).toContain('https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz');
    expect(t).toContain('Diem Nguyen');
    expect(t).toContain('Lucas Isaza');
    expect(t).toContain('2026-12-12');
    expect(t).toContain('2026-12-23');
    expect(t).toContain('!==');
    expect(t).toContain(calcText(l).presetNames['solo-chat']);
    expect(t).toContain(`/${l}/calculator/`);
    expect(t).not.toMatch(/you should|switch to|建議|IrisGo|AI Fund|Andrew Ng/);
  });

  it('says the post names no model and the band is not a Block bill', () => {
    expect(BUZZ_CASE.body.en).toContain('The original post does not name the models actually used or the monthly call volume. The band below is an assumption at public list price, not a measured Block bill.');
    expect(BUZZ_CASE.body['zh-tw']).toContain('原文未具名實際使用的模型與月呼叫量，以下為依公開牌價的假設試算帶，非 Block 實測帳單。');
    expect(BUZZ_CASE.body.ja).toContain('原文は、実際に使ったモデル名も、月間の呼び出し量も書いていない。以下は公開のリスト価格による仮定の試算帯で、Block の実測した請求ではない。');
  });

  it('card range is the Haiku lean floor and the Fable heavy ceiling', () => {
    const floor = quoteCost(opt('anthropic-claude-haiku-5-5'), lean).listUsd;
    const ceil = quoteCost(opt('anthropic-claude-fable-5-2'), heavy).listUsd;
    for (const l of LOCALES) expect(BUZZ_CASE.card[l].cost.value).toBe(`US$${floor.toFixed(2)}–${ceil.toFixed(2)}`);
  });
});

describe('the Anthropic research case: the 15× band matches the calculator', () => {
  const chat = { callsPerDay: 1, inputPerCall: 2_000, outputPerCall: 600, days: 30, cacheShare: 0, batchShare: 0 };
  const wide = { callsPerDay: 1, inputPerCall: 30_000, outputPerCall: 9_000, days: 30, cacheShare: 0, batchShare: 0 };
  const ids = [
    'anthropic-claude-fable-5-2', 'openai-gpt-6-3-astra',
    'anthropic-claude-opus-5-5', 'google-gemini-4-carbon',
    'anthropic-claude-sonnet-5-5', 'openai-gpt-6-2-sol',
    'xai-grok-4-7',
    'google-gemini-3-8-flash-from-2027-01-01', 'openai-gpt-6-1-terra',
    'google-gemini-3-8-flash-to-2026-12-31',
    'deepseek-flash-peak', 'deepseek-flash-offpeak',
    'anthropic-claude-haiku-5-5', 'openai-gpt-6-luna',
  ];
  const opt = (id: string) => modelOptions().find((m) => m.id === id)!;

  it('typed calls stay on the short-context tier', () => {
    for (const id of ids) {
      expect(quoteCost(opt(id), chat).tierApplied, id).toBe(false);
      expect(quoteCost(opt(id), wide).tierApplied, id).toBe(false);
    }
  });

  it.each(LOCALES)('%s: dollars, tokens, source and the eight sections', (l) => {
    const t = RESEARCH_CASE.body[l];
    expect([...t.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const k of EVIDENCE_LABELS) expect(t).toContain(`| \`${k}\` |`);
    for (const id of ids) {
      expect(t, id).toContain(`US$${quoteCost(opt(id), chat).listUsd.toFixed(2)}`);
      expect(t, id).toContain(`US$${quoteCost(opt(id), wide).listUsd.toFixed(2)}`);
    }
    for (const s of [n(2_000), n(600), n(30_000), n(9_000), n(60_000), n(18_000), n(900_000), n(270_000)]) expect(t).toContain(s);
    expect(t).toContain('https://www.anthropic.com/research/multi-agent-research-system');
    expect(t).toContain('Jeremy Hadfield');
    expect(t).toContain('Barry Zhang');
    expect(t).toContain('Kenneth');
    expect(t).toContain('Florian Scholz');
    expect(t).toContain('Jeremy Fox');
    expect(t).toContain('Daniel Ford');
    expect(t).toContain('2025-06-13');
    expect(t).toContain('2026-12-22');
    expect(t).toContain('2026-12-23');
    expect(t).toContain('In our data, agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats.');
    expect(t).toContain(calcText(l).presetNames['solo-chat']);
    expect(t).toContain(`/${l}/calculator/`);
    expect(t).not.toMatch(/you should|switch to|建議|IrisGo|AI Fund|Andrew Ng/);
  });

  it('says the post names no monthly volume and the band is not an Anthropic bill', () => {
    expect(RESEARCH_CASE.body.en).toContain('The original post does not publish a monthly query volume. The band below is an assumption at public list price, not a measured Anthropic bill.');
    expect(RESEARCH_CASE.body['zh-tw']).toContain('原文未公開月查詢量，以下為公開牌價假設帶，非 Anthropic 實測帳單。');
    expect(RESEARCH_CASE.body.ja).toContain('原文は月間のクエリ量を公開していない。以下は公開のリスト価格による仮定の試算帯で、Anthropic の実測した請求ではない。');
  });

  it('card range is the Haiku chat floor and the Fable 15× ceiling', () => {
    const floor = quoteCost(opt('anthropic-claude-haiku-5-5'), chat).listUsd;
    const ceil = quoteCost(opt('anthropic-claude-fable-5-2'), wide).listUsd;
    for (const l of LOCALES) expect(RESEARCH_CASE.card[l].cost.value).toBe(`US$${floor.toFixed(2)}–${ceil.toFixed(2)}`);
  });
});

describe('the Andrew Ng patterns case: the worked example matches the calculator', () => {
  const loads = {
    reflection: { callsPerDay: 2, inputPerCall: 2_000, outputPerCall: 600, days: 30, cacheShare: 0, batchShare: 0 },
    tool: { callsPerDay: 3, inputPerCall: 2_000, outputPerCall: 400, days: 30, cacheShare: 0, batchShare: 0 },
    planning: { callsPerDay: 3, inputPerCall: 2_000, outputPerCall: 800, days: 30, cacheShare: 0, batchShare: 0 },
    multi: { callsPerDay: 4, inputPerCall: 2_000, outputPerCall: 600, days: 30, cacheShare: 0, batchShare: 0 },
  };
  const ids = [
    'anthropic-claude-fable-5-2', 'openai-gpt-6-3-astra',
    'anthropic-claude-opus-5-5', 'google-gemini-4-carbon',
    'anthropic-claude-sonnet-5-5', 'openai-gpt-6-2-sol',
    'xai-grok-4-7',
    'google-gemini-3-8-flash-from-2027-01-01', 'openai-gpt-6-1-terra',
    'google-gemini-3-8-flash-to-2026-12-31',
    'deepseek-flash-peak', 'deepseek-flash-offpeak',
    'anthropic-claude-haiku-5-5', 'openai-gpt-6-luna',
  ];
  const opt = (id: string) => modelOptions().find((m) => m.id === id)!;
  const quotes = [
    'Reflection: The LLM examines its own work to come up with ways to improve it.',
    'Tool Use: The LLM is given tools such as web search, code execution, or any other function to help it gather information, take action, or process data.',
    'Planning: The LLM comes up with, and executes, a multistep plan to achieve a goal (for example, writing an outline for an essay, then doing online research, then writing a draft, and so on).',
    'Multi-agent collaboration: More than one AI agent work together, splitting up tasks and discussing and debating ideas, to come up with better solutions than a single agent would.',
    'GPT-3.5 (zero shot) was 48.1% correct. GPT-4 (zero shot) does better at 67.0%. However, the improvement from GPT-3.5 to GPT-4 is dwarfed by incorporating an iterative agent workflow. Indeed, wrapped in an agent loop, GPT-3.5 achieves up to 95.1%.',
    'Next week, I’ll elaborate on these design patterns and offer suggested readings for each.',
  ];

  it('typed calls stay on the short-context tier', () => {
    for (const id of ids) for (const w of Object.values(loads)) expect(quoteCost(opt(id), w).tierApplied, id).toBe(false);
  });

  it.each(LOCALES)('%s: dollars, inputs, source and the eight sections', (l) => {
    const t = NG_CASE.body[l];
    expect([...t.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const k of EVIDENCE_LABELS) expect(t).toContain(`| \`${k}\` |`);
    for (const id of ids) for (const w of Object.values(loads)) expect(t, id).toContain(`US$${quoteCost(opt(id), w).listUsd.toFixed(2)}`);
    for (const s of [n(2_000), n(400), n(600), n(800), n(120_000), n(180_000), n(240_000), n(36_000), n(72_000)]) expect(t).toContain(s);
    for (const q of quotes) expect(t).toContain(q);
    expect(t).toContain('https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/');
    expect(t).toContain('2024-03-20');
    expect(t).toContain('2026-12-24');
    expect(t).toContain('Analytics DeepLearning.AI');
    expect(t).toContain("Andrew's Letters");
    expect(t).toContain(calcText(l).presetNames['solo-chat']);
    expect(t).toContain(`/${l}/calculator/`);
    expect(t).toContain(`/${l}/cases/anthropic-multi-agent-research/`);
    expect(t).not.toMatch(/you should|switch to|建議|IrisGo|AI Fund|coffee|cup|咖啡|カップ/);
  });

  it('says the letter names no volume and the band is not his bill', () => {
    expect(NG_CASE.body.en).toContain('They are list price, not a bill, and not an Andrew Ng bill.');
    expect(NG_CASE.body['zh-tw']).toContain('它們是牌價，不是帳單，也不是 Andrew Ng 的帳單。');
    expect(NG_CASE.body.ja).toContain('リスト価格であり、請求書ではなく、Andrew Ng の請求でもありません。');
    expect(NG_CASE.body.en).toContain('The function\'s own price is not listed.');
    expect(NG_CASE.body['zh-tw']).toContain('函式本身的價格未記載。');
    expect(NG_CASE.body.ja).toContain('関数そのものの価格は記載なしです。');
    expect(NG_CASE.body.en).toContain('Not listed');
    expect(NG_CASE.body['zh-tw']).toContain('未記載');
    expect(NG_CASE.body.ja).toContain('記載なし');
  });

  it('ends on the reader\'s own agent, with no price', () => {
    expect(NG_CASE.body.en.trimEnd().endsWith('Your own agent is not one of these four examples. To have it taken apart the same way, write to [hello@harborclaw.ai](mailto:hello@harborclaw.ai).')).toBe(true);
    expect(NG_CASE.body['zh-tw'].trimEnd().endsWith('你自己的 agent 不是這四個例子之一。若要照同樣的方式拆開，寫信到 [hello@harborclaw.ai](mailto:hello@harborclaw.ai)。')).toBe(true);
    expect(NG_CASE.body.ja.trimEnd().endsWith('あなたのエージェントは、この4つの例ではありません。同じやり方で分解するには、[hello@harborclaw.ai](mailto:hello@harborclaw.ai) まで書いてください。')).toBe(true);
    for (const l of LOCALES) expect(NG_CASE.body[l]).toContain('free from start to finish'.replace('free from start to finish', l === 'en' ? 'free from start to finish' : l === 'zh-tw' ? '從頭到尾免費' : '最初から最後まで無料'));
  });

  it('card range is the Haiku reflection floor and the Fable multi-agent ceiling', () => {
    const floor = quoteCost(opt('anthropic-claude-haiku-5-5'), loads.reflection).listUsd;
    const ceil = quoteCost(opt('anthropic-claude-fable-5-2'), loads.multi).listUsd;
    for (const l of LOCALES) expect(NG_CASE.card[l].cost.value).toBe(`US$${floor.toFixed(2)}–${ceil.toFixed(2)}`);
  });
});

describe('built case pages', () => {
  it.each(LOCALES)('%s: list, article, nav link, home link, sitemap, llms.txt, twin and JSON-LD', (l) => {
    const url = `/${l}/cases/${RADAR_CASE.slug}/`;
    const page = read(join('dist', url, 'index.html'));
    const list = read(`dist/${l}/cases/index.html`);
    const home = read(`dist/${l}/index.html`);
    expect(list).toContain(`href="${url}"`);
    expect(CASES.map((c) => c.slug)).toEqual([NG_CASE.slug, RESEARCH_CASE.slug, BUZZ_CASE.slug, RADAR_CASE.slug]);
    expect(home).toMatch(new RegExp(`class="btn-primary" href="/${l}/cases/${CASES[0].slug}/"`));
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
  it.each(LOCALES)('%s: Buzz Healer is on the list, sitemap, hreflang, llms.txt and JSON-LD', (l) => {
    const url = `/${l}/cases/${BUZZ_CASE.slug}/`;
    const page = read(join('dist', url, 'index.html'));
    expect(read(`dist/${l}/cases/index.html`)).toContain(`href="${url}"`);
    expect(read(`dist/sitemap-${l}.xml`)).toContain(url);
    expect(read('dist/llms.txt')).toContain(`/${l}/cases/${BUZZ_CASE.slug}.md`);
    expect(read(`dist/${l}/cases/${BUZZ_CASE.slug}.md`)).toContain('`CALCULATED`');
    expect(page).toContain('<span class="ev ev-calculated">CALCULATED</span>');
    expect(page).toContain('hreflang="en"');
    expect(page).toContain('hreflang="zh-TW"');
    expect(page).toContain('hreflang="ja"');
    expect(page).toContain('hreflang="x-default"');
    const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld[0]).toMatchObject({ '@type': 'Article', headline: BUZZ_CASE.title[l], datePublished: BUZZ_CASE.published, dateModified: BUZZ_CASE.updated, author: { '@id': 'https://harborclaw.ai/#lman-chu' } });
  });
  it.each(LOCALES)('%s: the Anthropic research case is on the list, sitemap, hreflang, llms.txt and JSON-LD', (l) => {
    const url = `/${l}/cases/${RESEARCH_CASE.slug}/`;
    const page = read(join('dist', url, 'index.html'));
    expect(read(`dist/${l}/cases/index.html`)).toContain(`href="${url}"`);
    expect(read(`dist/${l}/cases/index.html`)).toContain(RESEARCH_CASE.title[l]);
    expect(read(`dist/sitemap-${l}.xml`)).toContain(url);
    expect(read('dist/llms.txt')).toContain(`/${l}/cases/${RESEARCH_CASE.slug}.md`);
    expect(read(`dist/${l}/cases/${RESEARCH_CASE.slug}.md`)).toContain('`REPORTED`');
    expect(page).toContain('<span class="ev ev-calculated">CALCULATED</span>');
    expect(page).toContain('hreflang="en"');
    expect(page).toContain('hreflang="zh-TW"');
    expect(page).toContain('hreflang="ja"');
    expect(page).toContain('hreflang="x-default"');
    const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld[0]).toMatchObject({ '@type': 'Article', headline: RESEARCH_CASE.title[l], datePublished: RESEARCH_CASE.published, dateModified: RESEARCH_CASE.updated, author: { '@id': 'https://harborclaw.ai/#lman-chu' } });
  });
  it.each(LOCALES)('%s: the Andrew Ng case is the latest one, and the coffee pitch is off the home page', (l) => {
    const url = `/${l}/cases/${NG_CASE.slug}/`;
    const page = read(join('dist', url, 'index.html'));
    const home = read(`dist/${l}/index.html`);
    expect(home).toContain(NG_CASE.title[l].replaceAll("'", '&#39;'));
    expect(home).toMatch(new RegExp(`class="btn-primary" href="${url}"`));
    expect(home).not.toContain('One coffee, one pack of files back.');
    expect(home).not.toContain('一杯咖啡，換一包回禮。');
    expect(home).not.toContain('コーヒー1杯で、ファイル一式。');
    expect(page).not.toContain('One coffee, one pack of files back.');
    expect(page).not.toContain('一杯咖啡，換一包回禮。');
    expect(read(`dist/${l}/cases/index.html`)).toContain(`href="${url}"`);
    expect(read(`dist/sitemap-${l}.xml`)).toContain(url);
    expect(read('dist/llms.txt')).toContain(`/${l}/cases/${NG_CASE.slug}.md`);
    expect(page).toContain('<div class="tblwrap is-scrollable" tabindex="0"><table class="case-wide">');
    expect(read(`dist/${l}/cases/${NG_CASE.slug}.md`)).toContain('hello@harborclaw.ai');
    const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld[0]).toMatchObject({ '@type': 'Article', headline: NG_CASE.title[l], datePublished: NG_CASE.published, dateModified: NG_CASE.updated, author: { '@id': 'https://harborclaw.ai/#lman-chu' } });
  });
});

describe('role card and calculator agree', () => {
  it.each(ROLE_LOCALES)('%s: names all six scenarios as the calculator prints them, and no retired one', (l) => {
    const names = calcText(l).presetNames, body = CHIEF_OF_STAFF.body[l];
    for (const p of PRESETS) expect(body).toContain(names[p.id]);
    for (const old of ['light-chat', 'heavy-research']) expect(body).not.toContain(names[old]);
  });
});
