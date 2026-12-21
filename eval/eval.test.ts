import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLAUDE_ARGS, parseClaudeJson } from '../src/lib/extract/adapters/cli-claude';
import { codexArgs, parseCodexEvents } from '../src/lib/extract/adapters/cli-codex';
import { geminiArgs, parseGeminiJson } from '../src/lib/extract/adapters/cli-gemini';
import { OpenAICompatibleExtractor } from '../src/lib/extract/adapters/http-openai';
import { createExtractor } from '../src/lib/extract';
import { cleanEnv } from '../src/lib/extract/run-cli';
import { parseModelJson } from '../src/lib/extract/schemas';
import { buildUserPayload } from '../src/lib/extract/prompt';
import { knownPlanIds } from '../src/lib/extract/known';
import type { ApiRecord, ExtractOutput, PlanRecord } from '../src/lib/extract/types';
import { checkQuote, loadGolden, valueInQuote, type GoldenEntry } from './golden';
import { score } from './score';

const golden = loadGolden();
const api = (model: string, tier: string | null, i: number | null, o: number | null): ApiRecord => ({ model, tier, input_usd_per_1m: i, output_usd_per_1m: o, context_length: null });
const plan = (product: string, billing: PlanRecord['billing'], price: number | null, currency = 'USD'): PlanRecord => ({ product, billing, price, currency, period: 'month' });
const ge = (id: string) => golden.entries.find((e) => e.id === id)!;

describe('golden set', () => {
  it('has 20 entries, 12 api + 8 plans, 0 pending_us_fetch (ChatGPT entries verified from the US-geo probe)', () => {
    expect(golden.entries).toHaveLength(20);
    expect(golden.entries.filter((e) => e.kind === 'api')).toHaveLength(12);
    expect(golden.entries.filter((e) => e.kind === 'plan')).toHaveLength(8);
    expect(golden.entries.filter((e) => e.status === 'pending_us_fetch')).toEqual([]);
    expect(golden.entries.filter((e) => e.snapshot_variant === 'us').map((e) => `${e.id}=${e.value}${e.currency}`)).toEqual(['plan-chatgpt-go=8USD', 'plan-chatgpt-plus=20USD']);
    for (const e of golden.entries.filter((x) => x.snapshot_variant === 'us')) expect(e.evidence?.workflow_run).toContain('/actions/runs/50708551542');
  });
  it('every entry has source_url, quote, unique id; verified entries have a value that appears in the quote', () => {
    expect(new Set(golden.entries.map((e) => e.id)).size).toBe(20);
    for (const e of golden.entries) {
      expect(e.source_url).toMatch(/^https:\/\//);
      expect(e.quote.length).toBeGreaterThan(5);
      if (e.status === 'verified') { expect(e.value).not.toBeNull(); expect(valueInQuote(e), e.id).toBe(true); }
      else expect(e.value).toBeNull();
    }
  });
  it('covers all five API vendors', () => expect(new Set(golden.entries.filter((e) => e.kind === 'api').map((e) => e.vendor))).toEqual(new Set(['Anthropic', 'OpenAI', 'Google', 'xAI', 'DeepSeek'])));
  it('api values agree with the published seed data', () => {
    const recs = JSON.parse(readFileSync('data/api-pricing.json', 'utf8')).records as { vendor: string; model: string; unit: string; price: number }[];
    for (const e of golden.entries.filter((x) => x.kind === 'api')) {
      const unit = e.field === 'input_per_1m' ? 'per_1m_input_tokens' : 'per_1m_output_tokens';
      expect(recs.some((r) => r.vendor === e.vendor && r.model === e.model && r.unit === unit && r.price === e.value), e.id).toBe(true);
    }
  });
  it('quote checker: finds quotes inside the right section only, ignores table pipes', () => {
    const text = '## A\n| x | $1 |\n## B\n| y | $2 |\n';
    const e = { id: 't', quote: 'y $2', section_heading: '## B' } as GoldenEntry;
    expect(checkQuote(e, text).ok).toBe(true);
    expect(checkQuote({ ...e, section_heading: '## A' }, text).ok).toBe(false);
    expect(checkQuote({ ...e, quote: 'y $3' }, text).ok).toBe(false);
  });
});

describe('scorer (fixtures)', () => {
  const pendingPlus = { ...ge('plan-chatgpt-plus'), status: 'pending_us_fetch' as const, value: null };
  const entries = [ge('api-anthropic-fable-5-2-input'), ge('api-anthropic-fable-5-2-output'), ge('api-anthropic-haiku-5-5-lte100k-input'), ge('plan-claude-pro-annual-per-month'), pendingPlus];
  it('perfect output scores 100% and skips pending entries', () => {
    const outputs: Record<string, ExtractOutput> = {
      'anthropic-api': { records: [api('Claude Fable 5.2', null, 8, 40), api('Claude Haiku 5.5', 'for prompts up to 100,000 tokens', 0.1, 0.5), api('Claude Haiku 5.5', 'for prompts over 100,000 tokens', 0.5, 2.5)] },
      'claude-consumer': { records: [plan('Claude Pro', 'annual', 17), plan('Claude Pro', 'monthly', 20)] },
    };
    const s = score(entries, outputs);
    expect(s.overall).toMatchObject({ n: 4, matched: 4, correct: 4, accuracy: 1 });
    expect(s.by_field.input_per_1m).toMatchObject({ n: 2, correct: 2 });
    expect(s.skipped_pending).toEqual(['plan-chatgpt-plus']);
  });
  it('wrong value, wrong tier row, missing model and wrong currency are all errors', () => {
    const outputs: Record<string, ExtractOutput> = {
      'anthropic-api': { records: [api('claude-fable-5-2', null, 10, null), api('Claude Haiku 5.5', 'for prompts over 100,000 tokens', 0.5, 2.5)] },
      'claude-consumer': { records: [plan('Pro', 'annual', 17, 'TWD')] },
    };
    const s = score(entries, outputs);
    const by = Object.fromEntries(s.entries.map((x) => [x.id, x]));
    expect(by['api-anthropic-fable-5-2-input']).toMatchObject({ matched: true, correct: false, got: 10 }); // name normalisation matches, value wrong
    expect(by['api-anthropic-fable-5-2-output']).toMatchObject({ matched: true, correct: false, got: null });
    expect(by['api-anthropic-haiku-5-5-lte100k-input'].matched).toBe(false); // only the over-100k row was returned
    expect(by['plan-claude-pro-annual-per-month']).toMatchObject({ matched: true, correct: false });
    expect(s.overall.correct).toBe(0);
  });
  it('accepts billing null for a monthly golden plan only when it is the sole record of that name', () => {
    const e = [ge('plan-claude-free')];
    expect(score(e, { 'claude-consumer': { records: [plan('Free', null, 0)] } }).overall.correct).toBe(1);
    expect(score(e, { 'claude-consumer': { records: [plan('Free', null, 0), plan('Free', 'annual', 0)] } }).overall.correct).toBe(0);
  });
  it('a source with invalid output scores zero for all its entries', () => {
    const s = score(entries, {});
    expect(s.overall).toMatchObject({ n: 4, matched: 0, correct: 0, accuracy: 0 });
  });
});

describe('known plans and the missing flag', () => {
  const team = ge('plan-gemini-team-standard-monthly');
  const gone: PlanRecord = { missing: true, product: 'Google AI Team Standard (per account)', billing: null, price: null, currency: null, period: null };
  it('a known plan flagged missing is a failed entry and is surfaced', () => {
    const s = score([team], { 'gemini-consumer': { records: [gone] } });
    expect(s.overall).toMatchObject({ n: 1, matched: 0, correct: 0 });
    expect(s.missing_known_plans).toEqual([{ id: team.id, how: 'flagged' }]);
    expect(s.entries[0].note).toMatch(/MISSING known plan/);
  });
  it('a missing flag cannot be bypassed by also returning a price', () => {
    const s = score([team], { 'gemini-consumer': { records: [{ ...gone, price: 25, currency: 'USD', billing: 'monthly' }] } });
    expect(s.overall.correct).toBe(0);
    expect(s.missing_known_plans[0].how).toBe('flagged');
  });
  it('silently dropping a known plan is also surfaced, differently', () => {
    const s = score([team], { 'gemini-consumer': { records: [plan('Google AI Pro', 'monthly', 19.99)] } });
    expect(s.missing_known_plans).toEqual([{ id: team.id, how: 'not_returned' }]);
  });
  it('found plans are not reported missing', () => {
    const s = score([team], { 'gemini-consumer': { records: [plan('Team Standard', 'monthly', 25)] } });
    expect(s.overall.correct).toBe(1);
    expect(s.missing_known_plans).toEqual([]);
  });
  it('schema accepts the missing flag; prompt lists known ids only for plans', () => {
    expect(parseModelJson('plans', JSON.stringify({ records: [gone] })).ok).toBe(true);
    const base = { vendor: 'v', sourceUrl: 'https://x.example', text: 't', asOf: '2026-12-21' };
    const p = buildUserPayload({ ...base, task: 'plans', knownPlans: ['Claude Pro', 'Claude Max'] });
    expect(p).toContain('["Claude Pro","Claude Max"]');
    expect(p).toContain('"missing":true');
    expect(buildUserPayload({ ...base, task: 'plans' })).not.toContain('Known plan ids');
    expect(buildUserPayload({ ...base, task: 'api-pricing', knownPlans: ['x'] })).not.toContain('Known plan ids');
  });
  it('knownPlanIds reads product names from a verified snapshot, deduplicated', () => {
    expect(knownPlanIds({ plans: [{ product: 'Claude Pro' }, { product: 'Claude Pro' }, { product: 'Claude Max' }, {}] })).toEqual(['Claude Pro', 'Claude Max']);
  });
});

describe('extractor plumbing', () => {
  it('parseModelJson accepts only JSON that matches the schema', () => {
    const ok = JSON.stringify({ records: [api('m', null, 1, 2)] });
    expect(parseModelJson('api-pricing', ok).ok).toBe(true);
    expect(parseModelJson('api-pricing', '```json\n' + ok + '\n```').ok).toBe(true);
    expect(parseModelJson('api-pricing', 'Sure! ' + ok).ok).toBe(false);
    expect(parseModelJson('api-pricing', '{"records":[{"model":"m"}]}').ok).toBe(false);
    expect(parseModelJson('plans', ok).ok).toBe(false);
    expect(parseModelJson('api-pricing', '{"records":[{"model":"m","tier":null,"input_usd_per_1m":-1,"output_usd_per_1m":null,"context_length":null}]}').ok).toBe(false);
  });
  it('claude adapter runs with no tools, no MCP, restricted settings, JSON output', () => {
    const a = CLAUDE_ARGS('claude-haiku-5-5');
    expect(a).toEqual(expect.arrayContaining(['-p', '--strict-mcp-config', '--restricted', '--no-session-persistence', '--disable-slash-commands']));
    expect(a[a.indexOf('--tools') + 1]).toBe('');
    expect(a).not.toContain('--mcp-config');
    expect(a).not.toContain('--bare');
    expect(a.join(' ')).not.toMatch(/dangerously|bypass/i);
  });
  it('codex adapter is read-only, ephemeral, ignores user config, schema-constrained', () => {
    const a = codexArgs('m', '/tmp/x', '/tmp/s.json', '/tmp/o.txt');
    expect(a[a.indexOf('-s') + 1]).toBe('read-only');
    expect(a).toEqual(expect.arrayContaining(['--ephemeral', '--ignore-user-config', '--ignore-rules', '--output-schema']));
    expect(a.at(-1)).toBe('-'); // prompt from stdin
  });
  it('gemini adapter denies tool approval and loads no extensions', () => {
    const a = geminiArgs('m');
    expect(a[a.indexOf('--approval-mode') + 1]).toBe('default');
    expect(a[a.indexOf('-e') + 1]).toBe('none');
    expect(a).not.toContain('--yolo');
  });
  it('parses usage from each CLI', () => {
    const c = parseClaudeJson(JSON.stringify({ result: '{}', is_error: false, total_cost_usd: 0.01, usage: { input_tokens: 10, cache_read_input_tokens: 5, output_tokens: 3 } }));
    expect(c.usage).toMatchObject({ input_tokens: 15, output_tokens: 3, reported_cost_usd: 0.01 });
    expect(parseClaudeJson('garbage').isError).toBe(true);
    const x = parseCodexEvents('{"type":"turn.completed","usage":{"input_tokens":7,"cached_input_tokens":2,"output_tokens":4}}\nnot json');
    expect(x.usage).toEqual({ input_tokens: 7, output_tokens: 4, cached_input_tokens: 2 });
    const g = parseGeminiJson('{"response":"{}","stats":{"models":{"m":{"tokens":{"prompt":9,"candidates":2,"thoughts":1}}}}}');
    expect(g).toMatchObject({ text: '{}', usage: { input_tokens: 9, output_tokens: 3 } });
  });
  it('child env carries no secrets', () => {
    const env = cleanEnv({ PATH: '/bin', HOME: '/h', OPENROUTER_API_KEY: 'x', GH_TOKEN: 'y', ANTHROPIC_API_KEY: 'z', LLM_API_KEY: 'w' });
    expect(Object.keys(env).sort()).toEqual(['HOME', 'PATH']);
  });
  it('http adapter is dormant without env and createExtractor rejects unknown specs', async () => {
    const r = await new OpenAICompatibleExtractor('m', {}).extract({ task: 'plans', vendor: 'v', sourceUrl: 'https://x.example', text: 't', asOf: '2026-12-21' });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/dormant/);
    expect(() => createExtractor('cli:nope:x')).toThrow();
    expect(createExtractor('cli:claude:claude-haiku-5-5').id).toBe('cli:claude:claude-haiku-5-5');
  });
});
