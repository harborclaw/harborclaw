import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeAjv } from '../src/lib/schemas';
import { evalGate, runApply } from '../scripts/radar-apply';
import { applyChanges, changeEntries, diffApi, diffPlans, exitCodeFor, safeMessage, type ApiRow, type PlanRow } from '../src/lib/radar-apply';
import type { ApiRecord, ExtractRequest, Extractor, PlanRecord } from '../src/lib/extract/types';

const MARKER = 'SNAPSHOT-BODY-MARKER-do-not-print';
const DATE = '2026-12-22';

let dir: string, dataDir: string, snaps: string;
const apiRows = (): ApiRow[] => JSON.parse(readFileSync(join(dataDir, 'api-pricing.json'), 'utf8')).records;
const rec = (model: string, tier: string | null, i: number | null, o: number | null): ApiRecord => ({ model, tier, input_usd_per_1m: i, output_usd_per_1m: o, context_length: null });

/** A fake extractor: no model call. It answers from a table keyed by source vendor. */
const fake = (answers: Record<string, ApiRecord[] | PlanRecord[] | 'fail'>): ((spec: string) => Extractor) => () => ({
  id: 'fake',
  async extract(req: ExtractRequest) {
    const a = answers[req.vendor + ':' + req.task];
    if (a === 'fail') return { ok: false, usage: {}, wall_ms: 1, error: 'output is not JSON' };
    return { ok: true, data: { records: a ?? [] } as never, usage: {}, wall_ms: 1 };
  },
});

// The current Anthropic API records, as the extractor would return them when nothing changed.
const unchangedAnthropic = (): ApiRecord[] => {
  const by = new Map<string, ApiRecord>();
  for (const r of apiRows().filter((x) => x.vendor === 'Anthropic' && x.source_url.includes('platform.claude.com'))) {
    const k = `${r.model}|${r.tier ?? ''}`;
    const e = by.get(k) ?? rec(r.model, r.tier ?? null, null, null);
    if (r.unit === 'per_1m_input_tokens') e.input_usd_per_1m = r.price;
    if (r.unit === 'per_1m_output_tokens') e.output_usd_per_1m = r.price;
    by.set(k, e);
  }
  return [...by.values()];
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'radar-apply-test-'));
  dataDir = join(dir, 'data'); snaps = join(dir, 'snaps');
  mkdirSync(dataDir); mkdirSync(snaps);
  for (const f of ['api-pricing', 'plans', 'changes']) cpSync(`data/${f}.json`, join(dataDir, `${f}.json`));
  writeFileSync(join(snaps, 'anthropic-api.txt'), `# Pricing\n${MARKER}\n`);
  writeFileSync(join(snaps, 'report.json'), JSON.stringify({ changed: [{ id: 'anthropic-api' }] }));
});

const run = (answers: Parameters<typeof fake>[0], extra: Partial<Parameters<typeof runApply>[0]> = {}) =>
  runApply({ snapshotsDir: snaps, dataDir, date: DATE, extractorFor: fake(answers), ...extra });

describe('radar:apply exit codes and summary', () => {
  it('3: nothing changed, nothing written', async () => {
    const before = readFileSync(join(dataDir, 'api-pricing.json'), 'utf8');
    const r = await run({ 'Anthropic:api-pricing': unchangedAnthropic() });
    expect(r.exit).toBe(3);
    expect(r.summary).toMatchObject({ exit_code: 3, wrote: false, changes: [], no_data_change: ['anthropic-api'], errors: [] });
    expect(readFileSync(join(dataDir, 'api-pricing.json'), 'utf8')).toBe(before);
  });

  it('0: a price change is written with verification auto, observed_at, source_url; the rest untouched', async () => {
    const recs = unchangedAnthropic();
    const sonnet = recs.find((x) => x.model === 'Claude Sonnet 5.5')!;
    sonnet.input_usd_per_1m = 2.5;
    const before = apiRows();
    const r = await run({ 'Anthropic:api-pricing': recs });
    expect(r.exit).toBe(0);
    expect(r.summary.wrote).toBe(true);
    expect(r.summary.changes).toEqual([{ file: 'api-pricing', id: 'anthropic-claude-sonnet-5-5-input', label: 'Anthropic Claude Sonnet 5.5 per_1m_input_tokens', old: 2, new: 2.5, source_url: 'https://platform.claude.com/docs/en/about-claude/pricing.md' }]);
    const after = apiRows();
    const row = after.find((x) => x.id === 'anthropic-claude-sonnet-5-5-input')!;
    expect(row).toMatchObject({ price: 2.5, observed_at: DATE, verified_at: DATE, verification: 'auto', source_url: 'https://platform.claude.com/docs/en/about-claude/pricing.md' });
    expect(after.filter((x) => x.id !== row.id)).toEqual(before.filter((x) => x.id !== row.id));
    expect(readFileSync(join(dataDir, 'api-pricing.json'), 'utf8').endsWith('\n')).toBe(true);
  });

  it('0: appends one valid changes.json entry per change, and a re-run adds nothing', async () => {
    const chgPath = join(dataDir, 'changes.json');
    const before = JSON.parse(readFileSync(chgPath, 'utf8'));
    const recs = unchangedAnthropic();
    recs.find((x) => x.model === 'Claude Sonnet 5.5')!.input_usd_per_1m = 2.5;
    const r = await run({ 'Anthropic:api-pricing': recs });
    expect(r.exit).toBe(0);
    const after = JSON.parse(readFileSync(chgPath, 'utf8'));
    expect(after.records.slice(0, before.records.length)).toEqual(before.records);
    const added = after.records.slice(before.records.length);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ id: `${DATE}-anthropic-claude-sonnet-5-5-input-price`, vendor: 'Anthropic', model: 'Claude Sonnet 5.5', unit: 'per_1m_input_tokens', change_type: 'price_change', price: 2.5, previous_price: 2, currency: 'USD', source_url: 'https://platform.claude.com/docs/en/about-claude/pricing.md', observed_at: DATE, verification: 'auto' });
    expect(added[0].i18n['zh-tw'].title).toBeTruthy();
    expect(r.summary.change_entries).toEqual([added[0].id]);
    const v = makeAjv().compile(JSON.parse(readFileSync('data/schema/changes.schema.json', 'utf8')));
    expect(v(after), JSON.stringify(v.errors)).toBe(true);
    // Same snapshot again: data already updated, so exit 3 and nothing appended.
    const again = await run({ 'Anthropic:api-pricing': recs });
    expect(again.exit).toBe(3);
    expect(JSON.parse(readFileSync(chgPath, 'utf8')).records).toHaveLength(after.records.length);
  });

  it('0: an entry id that already exists is not added twice', async () => {
    const chgPath = join(dataDir, 'changes.json');
    const recs = unchangedAnthropic();
    recs.find((x) => x.model === 'Claude Sonnet 5.5')!.input_usd_per_1m = 2.5;
    await run({ 'Anthropic:api-pricing': recs });
    const n = JSON.parse(readFileSync(chgPath, 'utf8')).records.length;
    // A second change to the same row on the same day: the data moves again, the entry id is the same.
    recs.find((x) => x.model === 'Claude Sonnet 5.5')!.input_usd_per_1m = 2.75;
    const r = await run({ 'Anthropic:api-pricing': recs });
    expect(r.exit).toBe(0);
    expect(r.summary.change_entries).toEqual([]);
    expect(JSON.parse(readFileSync(chgPath, 'utf8')).records).toHaveLength(n);
  });

  it('3 and 4 leave changes.json untouched', async () => {
    const chgPath = join(dataDir, 'changes.json');
    const before = readFileSync(chgPath, 'utf8');
    await run({ 'Anthropic:api-pricing': unchangedAnthropic() });
    const recs = unchangedAnthropic().filter((x) => x.model !== 'Claude Opus 5.5');
    recs.find((x) => x.model === 'Claude Sonnet 5.5')!.input_usd_per_1m = 3;
    await run({ 'Anthropic:api-pricing': recs });
    expect(readFileSync(chgPath, 'utf8')).toBe(before);
  });

  it('4: a known model missing from the extraction means a human must look, and nothing is written', async () => {
    const recs = unchangedAnthropic().filter((x) => x.model !== 'Claude Opus 5.5');
    recs.find((x) => x.model === 'Claude Sonnet 5.5')!.input_usd_per_1m = 3; // a real change in the same run must still not be written
    const before = readFileSync(join(dataDir, 'api-pricing.json'), 'utf8');
    const r = await run({ 'Anthropic:api-pricing': recs });
    expect(r.exit).toBe(4);
    expect(r.summary.missing_known_models.map((m) => m.id).sort()).toEqual(['anthropic-claude-opus-5-5-input', 'anthropic-claude-opus-5-5-output']);
    expect(r.summary.wrote).toBe(false);
    expect(readFileSync(join(dataDir, 'api-pricing.json'), 'utf8')).toBe(before);
  });

  it('4: an extractor failure or empty answer is an error, not "no change"', async () => {
    expect((await run({ 'Anthropic:api-pricing': 'fail' })).summary.errors[0]).toEqual({ source: 'anthropic-api', message: 'extractor failed: output is not JSON' });
    const r = await run({ 'Anthropic:api-pricing': [] });
    expect(r.exit).toBe(4);
    expect(r.summary.errors[0].message).toMatch(/no records/);
  });

  it('4: a missing snapshot file is an error', async () => {
    const r = await run({}, { sources: ['openai-api'] });
    expect(r.exit).toBe(4);
    expect(r.summary.errors).toEqual([{ source: 'openai-api', message: 'snapshot file missing' }]);
  });

  it('summary has the documented shape and never carries snapshot text', async () => {
    const r = await run({ 'Anthropic:api-pricing': unchangedAnthropic() });
    expect(Object.keys(r.summary).sort()).toEqual(['change_entries', 'changes', 'date', 'errors', 'exit_code', 'extractor', 'missing_known_models', 'missing_known_plans', 'ambiguous', 'no_data_change', 'schema', 'sources', 'wrote'].sort());
    expect(r.summary.extractor.api_pricing).toBe('cli:claude:claude-haiku-5-5');
    expect(JSON.stringify(r.summary)).not.toContain(MARKER);
    const failing = await run({ 'Anthropic:api-pricing': 'fail' });
    expect(JSON.stringify(failing.summary)).not.toContain(MARKER);
  });

  it('2: usage errors (no sources and no report, unknown source)', async () => {
    writeFileSync(join(snaps, 'report.json'), '{}');
    expect((await run({}, { sources: undefined })).exit).toBe(3); // report with no changed sources: nothing to do
    const noReport = mkdtempSync(join(tmpdir(), 'radar-apply-empty-'));
    expect((await runApply({ snapshotsDir: noReport, dataDir, extractorFor: fake({}) })).exit).toBe(2);
    expect((await run({}, { sources: ['nope'] })).exit).toBe(2);
  });

  it('2: refuses an extractor that has no 20/20 eval result', async () => {
    writeFileSync(join(dir, 'models.yaml'), 'tasks:\n  extract_api_pricing:\n    extractor: "cli:claude:claude-other-model"\n  extract_plans:\n    extractor: "cli:claude:claude-other-model"\n');
    const r = await run({}, { modelsPath: join(dir, 'models.yaml') });
    expect(r.exit).toBe(2);
    expect(r.usage).toMatch(/npm run eval:extract/);
  });
});

describe('eval gate', () => {
  it('passes for the configured Haiku 5.5 (20/20 result is committed)', () => expect(evalGate('cli:claude:claude-haiku-5-5')).toEqual({ ok: true }));
  it('fails for an unknown model, a missing directory, and a 19/20 result', () => {
    expect(evalGate('cli:claude:other').ok).toBe(false);
    expect(evalGate('x', join(dir, 'missing')).ok).toBe(false);
    const d = join(dir, 'res'); mkdirSync(d);
    writeFileSync(join(d, 'a.json'), JSON.stringify({ candidate: 'cli:claude:m', accuracy: { overall: { n: 20, correct: 19 } } }));
    expect(evalGate('cli:claude:m', d).ok).toBe(false);
    writeFileSync(join(d, 'b.json'), JSON.stringify({ candidate: 'cli:claude:m', accuracy: { overall: { n: 20, correct: 20 } } }));
    expect(evalGate('cli:claude:m', d).ok).toBe(true);
  });
});

describe('diff and apply (pure)', () => {
  const url = 'https://example.test/p';
  const row = (id: string, model: string, unit: string, price: number, tier?: string): ApiRow => ({ id, vendor: 'V', model, unit, price, tier, currency: 'USD', source_url: url, observed_at: '2026-01-01', verified_at: '2026-01-01', verification: 'human', confidence: 'high' });
  it('several candidates with different prices are ambiguous, equal price sets are unchanged', () => {
    const rows = [row('a-in', 'M', 'per_1m_input_tokens', 1, 'T'), row('b-in', 'M', 'per_1m_input_tokens', 2, 'T')];
    expect(diffApi(rows, [rec('M', 'T', 2, 0), rec('M', 'T', 1, 0)], url).unchanged).toBe(2);
    expect(diffApi(rows, [rec('M', 'T', 3, 0), rec('M', 'T', 1, 0)], url).ambiguous).toEqual(['a-in', 'b-in']);
  });
  it('new models are only counted as unmatched, never written', () => {
    const d = diffApi([row('a-in', 'M', 'per_1m_input_tokens', 1)], [rec('M', null, 1, 0), rec('Brand new', null, 9, 9)], url);
    expect(d.unmatched).toBe(1);
    expect(d.changes).toEqual([]);
  });
  const plan = (id: string, product: string, billing: string, price: number, extra: Partial<PlanRow> = {}): PlanRow => ({ id, vendor: 'V', product, billing, period: 'month', currency: 'USD', price, source_url: url, observed_at: '2026-01-01', verified_at: '2026-01-01', verification: 'auto', confidence: 'high', ...extra });
  it('plans: missing flag and absent plan both count as missing known plans; currency mismatch is a problem', () => {
    const rows = [plan('p1', 'Plus', 'monthly', 20), plan('p2', 'Go', 'monthly', 8), plan('p3', 'Pro', 'monthly', 100)];
    const found: PlanRecord[] = [
      { product: 'Plus', billing: 'monthly', price: 21, currency: 'USD', period: 'month' },
      { product: 'Go', billing: null, price: null, currency: null, period: null, missing: true },
      { product: 'Pro', billing: 'monthly', price: 100, currency: 'TWD', period: 'month' },
    ];
    const d = diffPlans(rows, found, url);
    expect(d.changes.map((c) => [c.id, c.old, c.new])).toEqual([['p1', 20, 21]]);
    expect(d.missing_known_plans).toEqual(['p2']);
    expect(d.problems[0]).toMatch(/currency TWD/);
    expect(diffPlans(rows.slice(0, 1), [], url).missing_known_plans).toEqual(['p1']);
  });
  it('plans: an annual price whose total is not re-extracted is ambiguous; a new total moves with the price', () => {
    const rows = [plan('pro-annual', 'Pro', 'annual', 17, { price_total: 200 })];
    expect(diffPlans(rows, [{ product: 'Pro', billing: 'annual', price: 18, currency: 'USD', period: 'month' }], url).ambiguous).toEqual(['pro-annual']);
    const d = diffPlans(rows, [{ product: 'Pro', billing: 'annual', price: 18, currency: 'USD', period: 'month', price_total: 216 }], url);
    expect(d.changes[0].price_total).toEqual({ old: 200, new: 216 });
    expect(applyChanges(rows, d.changes, DATE)[0]).toMatchObject({ price: 18, price_total: 216, verification: 'auto', observed_at: DATE });
  });
  it('exitCodeFor and safeMessage', () => {
    const base = { changes: [], missing_known_plans: [], missing_known_models: [], ambiguous: [], errors: [] };
    expect(exitCodeFor(base)).toBe(3);
    expect(exitCodeFor({ ...base, changes: [{} as never] })).toBe(0);
    expect(exitCodeFor({ ...base, changes: [{} as never], ambiguous: [{ source: 's', id: 'i' }] })).toBe(4);
    expect(safeMessage('a\n\n  b'.padEnd(500, 'x')).length).toBeLessThanOrEqual(160);
    expect(safeMessage('a\nb')).toBe('a b');
  });
});

describe('CLI refuses to put the summary inside the repo', () => {
  it('has the guard', () => expect(readFileSync('scripts/radar-apply.ts', 'utf8')).toContain('--summary must be outside the repository'));
  it('exists as an npm script', () => expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['radar:apply']).toMatch(/radar-apply/));
  it('does not touch the real data dir in these tests', () => expect(existsSync('data/api-pricing.json')).toBe(true));
});

describe('change entries from radar:apply render on the site', () => {
  it('plan entries validate too', () => {
    const plan: PlanRow = { id: 'v-pro-monthly', vendor: 'V', product: 'Pro', billing: 'monthly', period: 'month', currency: 'USD', price: 20, source_url: 'https://example.test/p', observed_at: '2026-01-01', verified_at: '2026-01-01', verification: 'auto', confidence: 'high' };
    const e = changeEntries([{ file: 'plans', id: 'v-pro-monthly', label: 'x', old: 20, new: 22, source_url: 'https://example.test/p' }], { 'api-pricing': [], plans: [plan] }, DATE);
    const doc = { ...JSON.parse(readFileSync('data/changes.json', 'utf8')), records: e };
    const v = makeAjv().compile(JSON.parse(readFileSync('data/schema/changes.schema.json', 'utf8')));
    expect(v(doc), JSON.stringify(v.errors)).toBe(true);
    expect(e[0]).toMatchObject({ product: 'Pro', period: 'month', price: 22, previous_price: 20 });
  });

  it('build (in a temp copy of the repo): /changes page, entry page and feed include an auto entry in both locales', () => {
    const copy = mkdtempSync(join(tmpdir(), 'radar-site-'));
    const out = join(copy, 'dist');
    execFileSync('rsync', ['-a', '--exclude', 'node_modules', '--exclude', 'dist', '--exclude', '.git', '--exclude', '.snapshots', './', `${copy}/`]);
    symlinkSync(join(process.cwd(), 'node_modules'), join(copy, 'node_modules'));
    const live = JSON.parse(readFileSync('data/changes.json', 'utf8'));
    const api = JSON.parse(readFileSync('data/api-pricing.json', 'utf8')).records.find((r: ApiRow) => r.unit === 'per_1m_input_tokens');
    const [entry] = changeEntries([{ file: 'api-pricing', id: api.id, label: 'x', old: api.price, new: api.price + 1, source_url: api.source_url }], { 'api-pricing': [api], plans: [] }, '2099-01-01');
    writeFileSync(join(copy, 'data/changes.json'), JSON.stringify({ ...live, records: [...live.records, entry] }, null, 2) + '\n');
    execFileSync('node', [join(process.cwd(), 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: copy, stdio: 'pipe' });
    for (const lang of ['en', 'zh-tw']) {
      expect(readFileSync(join(out, lang, 'changes', 'index.html'), 'utf8')).toContain(`changes/${entry.id}/`);
      expect(existsSync(join(out, lang, 'changes', entry.id, 'index.html'))).toBe(true);
      expect(readFileSync(join(out, lang, 'changes', 'feed.xml'), 'utf8')).toContain(`changes/${entry.id}/`);
    }
  }, 180_000);
});
