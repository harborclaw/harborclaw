import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRESETS, formatUsd, quoteCost, quoteNotes, workloadOf, type QuoteModel } from '../src/lib/calc';
import { modelOptions } from '../src/lib/calc-data';
import { apiPrices } from '../src/lib/data';

const byId = (id: string): QuoteModel => {
  const m = modelOptions().find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};
const preset = (id: string) => {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return p;
};
const bill = (id: string, scenario: string) => quoteCost(byId(id), workloadOf(preset(scenario)));
const usd = (id: string, scenario: string) => ({ list: formatUsd(bill(id, scenario).listUsd), effective: formatUsd(bill(id, scenario).effectiveUsd) });

describe('quoteCost on verified rows', () => {
  it('matches the published list and effective examples', () => {
    expect(usd('anthropic-claude-fable-5-2', 'solo-chat')).toEqual({ list: '$30.00', effective: '$28.83' });
    expect(usd('anthropic-claude-fable-5-2', 'coding')).toEqual({ list: '$1,044.00', effective: '$385.88' });
    expect(usd('anthropic-claude-fable-5-2', 'coding-batch')).toEqual({ list: '$1,044.00', effective: '$289.41' });
    expect(usd('anthropic-claude-fable-5-2', 'long-context').list).toBe('$259.20');
    expect(usd('anthropic-claude-haiku-5-5', 'long-context')).toEqual({ list: '$16.20', effective: '$13.50' });
    expect(bill('anthropic-claude-haiku-5-5', 'long-context').tierApplied).toBe(true);
    expect(usd('openai-gpt-6-luna', 'long-context').list).toBe('$3.24');
    expect(bill('openai-gpt-6-luna', 'long-context').withinThreshold).toBe(true);
    expect(bill('openai-gpt-6-luna', 'long-context').tierApplied).toBe(false);
    expect(usd('google-gemini-3-8-flash-to-2026-12-31', 'coding')).toEqual({ list: '$97.88', effective: '$40.92' });
    expect(usd('google-gemini-3-8-flash-to-2026-12-31', 'coding-batch').effective).toBe('$30.69');
    expect(usd('google-gemini-3-8-flash-from-2027-01-01', 'solo-chat').list).toBe('$5.63');
    expect(usd('google-gemini-3-8-flash-from-2027-01-01', 'coding').list).toBe('$195.75');
    expect(usd('xai-grok-4-7', 'coding')).toEqual({ list: '$246.60', effective: '$120.04' });
    expect(usd('xai-grok-4-7', 'long-context')).toEqual({ list: '$125.76', effective: '$107.76' });
    expect(bill('xai-grok-4-7', 'coding-batch').batchListed).toBe(false);
    expect(usd('xai-grok-4-7', 'coding-batch').effective).toBe('$120.04');
    expect(usd('deepseek-flash-offpeak', 'coding')).toEqual({ list: '$19.04', effective: '$6.63' });
    expect(usd('deepseek-flash-offpeak', 'coding-batch').effective).toBe('$6.63');
    expect(quoteNotes(bill('deepseek-flash-offpeak', 'coding-batch'))).toContain('batch_missing');
    expect(quoteNotes(bill('google-gemini-4-carbon', 'coding'))).toContain('cache_write_missing');
    expect(quoteCost(byId('anthropic-claude-fable-5-2'), workloadOf(preset('coding'))).cacheWriteApplied).toBe(false);
  });

  it('switches tier on the published token boundary, and leaves a missing price off the bill', () => {
    const haiku = byId('anthropic-claude-haiku-5-5');
    const grok = byId('xai-grok-4-7');
    const astra = byId('openai-gpt-6-3-astra');
    const at = (m: QuoteModel, inputPerCall: number) => quoteCost(m, { callsPerDay: 1, inputPerCall, outputPerCall: 0, days: 1, cacheShare: 0, batchShare: 0 });
    expect(at(haiku, 100_000).tierApplied).toBe(false);
    expect(at(haiku, 100_001).tierApplied).toBe(true);
    expect(at(grok, 199_999).tierApplied).toBe(false);
    expect(at(grok, 200_000).tierApplied).toBe(true);
    expect(at(astra, 250_000).withinThreshold).toBe(true);
    expect(at(astra, 272_000).tierApplied).toBe(false);
    expect(at(astra, 272_001).tierApplied).toBe(true);
    const bare: QuoteModel = {
      id: 'bare', label: 'bare', verifiedAt: '2026-12-22', source: 'https://example.com/price',
      standard: { input: 2, output: 10, cacheRead: null, batchInput: null, batchOutput: null, batchCacheRead: null },
      long: null, threshold: null, cmp: null, withinLabel: false, stackCacheOnBatch: false, cacheWriteListed: false,
    };
    const hit = quoteCost(bare, { callsPerDay: 1, inputPerCall: 1_000_000, outputPerCall: 0, days: 1, cacheShare: 0.9, batchShare: 0.5 });
    expect(hit.effectiveUsd).toBeCloseTo(hit.listUsd, 10);
    expect(hit.cacheReadApplied).toBe(false);
    expect(hit.batchApplied).toBe(false);
    expect(quoteNotes(hit)).toEqual(expect.arrayContaining(['cache_read_missing', 'batch_missing', 'cache_write_missing']));
  });
});

describe('schema 1.1 backfill', () => {
  const rows = apiPrices();
  const file = JSON.parse(readFileSync('data/api-pricing.json', 'utf8')) as { schema_version: string; license: string; records: { price: number; source_url?: string; verified_at?: string; observed_at?: string }[] };

  it('stays CC BY 4.0, keeps the original Fable input row, and does not invent a zero', () => {
    expect(file.schema_version).toBe('1.1');
    expect(file.license).toBe('CC-BY-4.0');
    const fable = rows.find((r) => r.id === 'anthropic-claude-fable-5-2-input')!;
    expect(fable.price).toBe(8);
    expect(fable.verified_at).toBe('2026-12-21');
    expect(rows.some((r) => r.price === 0)).toBe(false);
    for (const r of file.records) {
      expect(r.source_url).toMatch(/^https:\/\//);
      expect(r.verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (r.observed_at === '2026-12-22') expect(r.verified_at).toBe('2026-12-22');
    }
  });

  it('leaves Google cache write, and xAI and DeepSeek batch, unlisted', () => {
    expect(rows.some((r) => r.vendor === 'Google' && r.unit === 'per_1m_cache_write_tokens')).toBe(false);
    expect(rows.some((r) => (r.vendor === 'xAI' || r.vendor === 'DeepSeek') && r.unit.startsWith('per_1m_batch'))).toBe(false);
    expect(rows.some((r) => r.vendor === 'xAI' && r.unit === 'per_1m_cached_input_tokens')).toBe(true);
    expect(rows.some((r) => r.vendor === 'DeepSeek' && r.unit === 'per_1m_cached_input_tokens')).toBe(true);
    expect(rows.some((r) => r.vendor === 'Anthropic' && r.unit === 'per_1m_cache_write_tokens')).toBe(true);
    expect(rows.some((r) => r.vendor === 'OpenAI' && r.unit === 'per_1m_batch_output_tokens')).toBe(true);
  });
});

describe('monthly report script', () => {
  const tsx = join('node_modules', '.bin', 'tsx');
  it('refuses an output directory inside the repo', () => {
    expect(() => execFileSync(tsx, ['scripts/generate-monthly-report.ts', '--out-dir', 'data', '--month', '2026-12'], { encoding: 'utf8' })).toThrow();
    expect(existsSync('data/americano-monthly-cost-report-2026-12-en.md')).toBe(false);
  });

  it('writes arithmetic outside the repo without banned wording', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hc-report-'));
    try {
      execFileSync(tsx, ['scripts/generate-monthly-report.ts', '--out-dir', dir, '--month', '2026-12'], { encoding: 'utf8' });
      const en = readFileSync(join(dir, 'americano-monthly-cost-report-2026-12-en.md'), 'utf8');
      const zh = readFileSync(join(dir, 'americano-monthly-cost-report-2026-12-zh-tw.md'), 'utf8');
      expect(en).toContain('$1,044.00');
      expect(en).toContain('$385.88');
      expect(en).toContain('$289.41');
      expect(en).toContain('https://harborclaw.ai/en/terms/');
      expect(en).toContain('not a break-even');
      expect(zh).toContain('上限未公開，這不是損益兩平');
      expect(zh).toContain('https://harborclaw.ai/zh-tw/terms/');
      expect(zh).toContain('專業意見');
      for (const text of [en, zh]) {
        expect(text).not.toMatch(/IrisGo|AI Fund|Andrew Ng|吳恩達|Heimdall|\/Users\/|\/tmp\/|you should|switch to|建議/);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
