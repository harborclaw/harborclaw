// Local extraction eval. Usage:
//   tsx eval/run.ts --candidate cli:claude:claude-haiku-5-5 [--candidate cli:codex:<model> ...] [--snapshots .snapshots/live] [--only source-id,...]
// Runs the extraction prompt over stored snapshots, scores against the golden set, writes eval/results/<date>-<slug>.json.
// LLM calls go through CLI adapters only (no tools, empty temp dir, stdin in, JSON out). No API keys are read.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createExtractor } from '../src/lib/extract';
import { normalizeBody } from '../src/lib/extract/text';
import type { ExtractOutput } from '../src/lib/extract/types';
import { SOURCES } from '../scripts/fetch/sources';
import { loadGolden, sourceKey } from './golden';
import { score } from './score';

const args = process.argv.slice(2);
const all = (n: string) => args.flatMap((a, i) => (a === `--${n}` ? [args[i + 1]] : []));
const one = (n: string) => all(n)[0];
const candidates = all('candidate');
if (!candidates.length) { console.error('need at least one --candidate <spec>'); process.exit(2); }
const snapDir = one('snapshots') ?? '.snapshots/live';
const only = one('only')?.split(',');
const asOf = one('as-of') ?? new Date().toISOString().slice(0, 10);
const golden = loadGolden(one('golden'));
const verified = golden.entries.filter((e) => e.status === 'verified');
const sourceKeys = [...new Set(verified.map(sourceKey))].filter((k) => !only || only.includes(k));

mkdirSync('eval/results', { recursive: true });
for (const spec of candidates) {
  const ex = createExtractor(spec);
  const outputs: Record<string, ExtractOutput | undefined> = {};
  const perSource: Record<string, unknown> = {};
  const totals = { input_tokens: 0, output_tokens: 0, cached_input_tokens: 0, reported_cost_usd: 0, wall_ms: 0, calls: 0, failed: 0, tokens_reported: false };
  for (const key of sourceKeys) {
    const [id, variant] = key.split('@');
    const src = SOURCES.find((s) => s.id === id)!;
    const file = join(variant ? join(snapDir, '..', variant) : snapDir, `${id}.${src.format === 'html' ? 'html' : 'txt'}`);
    if (!existsSync(file)) { perSource[key] = { error: 'snapshot missing' }; totals.failed++; continue; }
    const text = normalizeBody(readFileSync(file, 'utf8'), src.format);
    console.log(`[${spec}] ${key} (${text.length} chars) ...`);
    // Known plan ids = the verified plans for this source (the golden set is the previous verified snapshot).
    const knownPlans = src.kind === 'plans' ? [...new Set(verified.filter((e) => sourceKey(e) === key && e.kind === 'plan').map((e) => e.product!))] : undefined;
    const r = await ex.extract({ task: src.kind, vendor: src.vendor, sourceUrl: src.url, text, asOf, knownPlans });
    totals.calls++; totals.wall_ms += r.wall_ms;
    if (r.usage.input_tokens !== undefined || r.usage.output_tokens !== undefined) totals.tokens_reported = true;
    totals.input_tokens += r.usage.input_tokens ?? 0; totals.output_tokens += r.usage.output_tokens ?? 0;
    totals.cached_input_tokens += r.usage.cached_input_tokens ?? 0; totals.reported_cost_usd += r.usage.reported_cost_usd ?? 0;
    if (r.ok) outputs[key] = r.data; else totals.failed++;
    perSource[key] = { ok: r.ok, error: r.error, wall_ms: r.wall_ms, usage: r.usage, records: r.data?.records.length, output: r.data?.records };
    console.log(`  -> ${r.ok ? `ok, ${r.data!.records.length} records` : `FAILED: ${r.error}`} in ${(r.wall_ms / 1000).toFixed(1)}s`);
  }
  const s = score(verified.filter((e) => sourceKeys.includes(sourceKey(e))), outputs);
  const result = {
    candidate: spec, date: asOf, golden: golden.created, snapshots: snapDir,
    note: 'wall_ms and tokens are as reported by the CLI; reported_cost_usd is an API-equivalent figure when the CLI gives one (usage here runs on a subscription login).',
    totals: { ...totals, wall_s: Math.round(totals.wall_ms / 100) / 10 },
    accuracy: { overall: s.overall, by_field: s.by_field }, skipped_pending: s.skipped_pending, missing_known_plans: s.missing_known_plans,
    per_source: perSource, entries: s.entries,
  };
  const slug = spec.replace(/[^a-z0-9.]+/gi, '-').replace(/^-|-$/g, '');
  const outFile = join('eval/results', `${asOf}-${slug}.json`);
  writeFileSync(outFile, JSON.stringify(result, null, 2) + '\n');
  console.log(`${spec}: overall ${s.overall.correct}/${s.overall.n} correct (${(s.overall.accuracy * 100).toFixed(0)}%) -> ${outFile}`);
  if (s.missing_known_plans.length) console.log(`  MISSING known plans: ${s.missing_known_plans.map((m) => `${m.id} (${m.how})`).join(', ')}`);
}
