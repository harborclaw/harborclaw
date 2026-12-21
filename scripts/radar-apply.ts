// Usage: npm run radar:apply -- --snapshots <dir> [--sources a,b] [--summary <file outside the repo>]
// The one entry point for turning a downloaded radar snapshot into data/*.json updates. All LLM reading happens inside the
// tool-less extractor subprocess (cli:claude, no tools, empty cwd, stdin, JSON only); this script never prints snapshot text.
// Exit: 0 changes written | 3 no data change | 4 a human must look (missing known plan/model, ambiguity, validation or extractor error; nothing written) | 2 usage or config error.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { createExtractor } from '../src/lib/extract';
import { loadModelsConfig } from '../src/lib/extract/config';
import { normalizeBody } from '../src/lib/extract/text';
import type { ApiRecord, Extractor, PlanRecord } from '../src/lib/extract/types';
import {
  changeEntries,
  applyChanges, diffApi, diffPlans, exitCodeFor, hasProblem, safeMessage,
  type ApiRow, type Change, type Diff, type PlanFound, type PlanRow, type Summary, type SourceOutcome,
} from '../src/lib/radar-apply';
import { makeAjv, readJson } from '../src/lib/schemas';
import { claudePlans, parseClaudePricing } from './fetch/parse-claude';
import { SOURCES } from './fetch/sources';

/** The extractor must have scored 20/20 (or better, on a golden set of at least 20) in eval/results before it may write data. */
export function evalGate(spec: string, resultsDir = 'eval/results'): { ok: boolean; reason?: string } {
  if (!existsSync(resultsDir)) return { ok: false, reason: `no ${resultsDir}` };
  for (const f of readdirSync(resultsDir).filter((x) => x.endsWith('.json'))) {
    try {
      const r = JSON.parse(readFileSync(join(resultsDir, f), 'utf8'));
      const o = r?.accuracy?.overall;
      if (r.candidate === spec && o && o.n >= 20 && o.correct === o.n) return { ok: true };
    } catch { /* not a result file */ }
  }
  return { ok: false, reason: `${spec} has no eval result at 20/20. Run: npm run eval:extract -- --candidate ${spec}` };
}

const readAbs = <T>(p: string): T => JSON.parse(readFileSync(resolve(p), 'utf8')) as T;

export interface ApplyOptions {
  snapshotsDir: string;
  sources?: string[];
  dataDir?: string;
  date?: string;
  extractorFor?: (spec: string) => Extractor;
  modelsPath?: string;
  resultsDir?: string;
}
export interface ApplyResult { summary: Summary; exit: 0 | 2 | 3 | 4; usage?: string }

const FILE_OF = { 'api-pricing': 'api-pricing', plans: 'plans' } as const;

export async function runApply(o: ApplyOptions): Promise<ApplyResult> {
  const dataDir = o.dataDir ?? 'data';
  const date = o.date ?? new Date().toISOString().slice(0, 10);
  const blank = (): Summary => ({ schema: 1, change_entries: [], date, extractor: {}, sources: [], changes: [], missing_known_plans: [], missing_known_models: [], ambiguous: [], no_data_change: [], errors: [], exit_code: 3, wrote: false });
  const summary = blank();
  const usage = (m: string): ApplyResult => ({ summary, exit: 2, usage: m });

  const reportPath = join(o.snapshotsDir, 'report.json');
  let ids = o.sources;
  if (!ids) {
    if (!existsSync(reportPath)) return usage('no --sources and no report.json in the snapshots dir');
    ids = (JSON.parse(readFileSync(reportPath, 'utf8')).changed ?? []).map((c: { id: string }) => c.id);
  }
  const unknown = ids!.filter((id) => !SOURCES.some((s) => s.id === id));
  if (unknown.length) return usage(`unknown source(s): ${unknown.join(', ')}`);

  const cfg = loadModelsConfig(o.modelsPath);
  const specs = { 'api-pricing': cfg.tasks.extract_api_pricing?.extractor, plans: cfg.tasks.extract_plans?.extractor } as const;
  const todo = ids!.map((id) => SOURCES.find((s) => s.id === id)!);
  const needed = new Set(todo.filter((s) => s.parser === 'llm').map((s) => specs[s.kind]));
  for (const spec of needed) {
    if (!spec) return usage('config/models.yaml has no extractor for a needed task');
    const g = evalGate(spec, o.resultsDir);
    if (!g.ok) return usage(`extractor not eval-verified: ${g.reason}`);
  }
  summary.extractor = { api_pricing: specs['api-pricing'] ?? '', plans: specs.plans ?? '' };

  const files = {
    'api-pricing': readAbs<{ records: ApiRow[] }>(join(dataDir, 'api-pricing.json')),
    plans: readAbs<{ records: PlanRow[] }>(join(dataDir, 'plans.json')),
  };
  const changes: Change[] = [];
  const extractorFor = o.extractorFor ?? createExtractor;

  for (const src of todo) {
    const out: SourceOutcome = { id: src.id, status: 'no_data_change' };
    summary.sources.push(out);
    if (src.parser === 'none') { out.status = 'skipped'; out.detail = 'no automatic parser for this source'; continue; }
    const file = join(o.snapshotsDir, `${src.id}.${src.format === 'html' ? 'html' : 'txt'}`);
    if (!existsSync(file)) { out.status = 'error'; summary.errors.push({ source: src.id, message: 'snapshot file missing' }); continue; }
    const raw = readFileSync(file, 'utf8');
    let diff: Diff;
    try {
      if (src.kind === 'api-pricing') {
        const r = await extractorFor(specs['api-pricing']!).extract({ task: 'api-pricing', vendor: src.vendor, sourceUrl: src.url, text: normalizeBody(raw, src.format), asOf: date });
        if (!r.ok || !r.data) throw new Error(`extractor failed: ${safeMessage(r.error)}`);
        const recs = r.data.records as ApiRecord[];
        if (!recs.length) throw new Error('extractor returned no records');
        out.records_extracted = recs.length;
        diff = diffApi(files['api-pricing'].records, recs, src.url);
      } else {
        const known = [...new Set(files.plans.records.filter((p) => p.source_url === src.url).map((p) => p.product))];
        let recs: PlanFound[];
        if (src.parser === 'claude-data-plan') {
          recs = claudePlans(parseClaudePricing(raw)).map((p) => ({ product: p.product, billing: p.billing, price: p.price, currency: p.currency, period: p.period, price_total: p.price_total }));
        } else {
          const r = await extractorFor(specs.plans!).extract({ task: 'plans', vendor: src.vendor, sourceUrl: src.url, text: normalizeBody(raw, src.format), asOf: date, knownPlans: known.length ? known : undefined });
          if (!r.ok || !r.data) throw new Error(`extractor failed: ${safeMessage(r.error)}`);
          recs = r.data.records as PlanRecord[];
        }
        if (!recs.length && known.length) throw new Error('no plan records found');
        out.records_extracted = recs.length;
        diff = diffPlans(files.plans.records, recs, src.url);
      }
    } catch (e) {
      out.status = 'error'; summary.errors.push({ source: src.id, message: safeMessage((e as Error).message) }); continue;
    }
    out.unmatched = diff.unmatched;
    summary.missing_known_plans.push(...diff.missing_known_plans.map((id) => ({ source: src.id, id })));
    summary.missing_known_models.push(...diff.missing_known_models.map((id) => ({ source: src.id, id })));
    summary.ambiguous.push(...diff.ambiguous.map((id) => ({ source: src.id, id })));
    for (const p of diff.problems) summary.errors.push({ source: src.id, message: safeMessage(p) });
    if (hasProblem(diff)) out.status = 'error';
    else if (diff.changes.length) out.status = 'changed';
    else summary.no_data_change.push(src.id);
    changes.push(...diff.changes);
  }
  summary.changes = changes;
  summary.exit_code = exitCodeFor(summary);

  if (summary.exit_code === 0) {
    // Validate the would-be files against the schemas before anything is written.
    const next = {
      'api-pricing': { ...files['api-pricing'], records: applyChanges(files['api-pricing'].records, changes.filter((c) => c.file === 'api-pricing'), date) },
      plans: { ...files.plans, records: applyChanges(files.plans.records, changes.filter((c) => c.file === 'plans'), date) },
    };
    // data/changes.json: one entry per real change; ids already present are skipped, so a re-run never duplicates.
    const chg = readAbs<{ records: { id: string }[] }>(join(dataDir, 'changes.json'));
    const fresh = changeEntries(changes, { 'api-pricing': files['api-pricing'].records, plans: files.plans.records }, date).filter((e) => !chg.records.some((r) => r.id === e.id));
    const nextChanges = { ...chg, records: [...chg.records, ...fresh] };
    const ajv = makeAjv();
    {
      const validate = ajv.compile(readJson('data/schema/changes.schema.json'));
      if (!validate(nextChanges)) {
        summary.errors.push({ source: 'changes', message: safeMessage(`schema: ${(validate.errors ?? []).slice(0, 2).map((e) => `${e.instancePath} ${e.message}`).join('; ')}`) });
        summary.exit_code = 4;
      }
    }
    for (const name of ['api-pricing', 'plans'] as const) {
      const validate = ajv.compile(readJson(`data/schema/${FILE_OF[name]}.schema.json`));
      if (!validate(next[name])) {
        summary.errors.push({ source: name, message: safeMessage(`schema: ${(validate.errors ?? []).slice(0, 2).map((e) => `${e.instancePath} ${e.message}`).join('; ')}`) });
        summary.exit_code = 4;
      }
    }
    if (summary.exit_code === 0) {
      for (const name of ['api-pricing', 'plans'] as const)
        if (changes.some((c) => c.file === name)) writeFileSync(join(dataDir, `${name}.json`), JSON.stringify(next[name], null, 2) + '\n');
      summary.change_entries = fresh.map((e) => e.id);
      if (fresh.length) writeFileSync(join(dataDir, 'changes.json'), JSON.stringify(nextChanges, null, 2) + '\n');
      summary.wrote = true;
    }
  }
  return { summary, exit: summary.exit_code };
}

if (process.argv[1]?.endsWith('radar-apply.ts')) {
  const argv = process.argv.slice(2);
  const arg = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
  const snapshots = arg('snapshots');
  if (!snapshots) { console.error('usage: npm run radar:apply -- --snapshots <dir> [--sources a,b] [--summary <file outside the repo>]'); process.exit(2); }
  const date = new Date().toISOString().slice(0, 10);
  const summaryPath = resolve(arg('summary') ?? join(tmpdir(), 'harborclaw-radar-apply', `${date}-${Date.now()}.json`));
  const rel = relative(process.cwd(), summaryPath);
  if (!rel.startsWith('..') && !isAbsolute(rel)) { console.error('--summary must be outside the repository'); process.exit(2); }
  const r = await runApply({ snapshotsDir: snapshots, sources: arg('sources')?.split(',').filter(Boolean) });
  if (r.exit === 2) { console.error(r.usage); process.exit(2); }
  r.summary.summary_file = summaryPath;
  mkdirSync(dirname(summaryPath), { recursive: true });
  const text = JSON.stringify(r.summary, null, 2) + '\n';
  writeFileSync(summaryPath, text);
  process.stdout.write(text);
  process.exit(r.exit);
}
