import type { ApiRecord, ExtractOutput, PlanRecord } from '../src/lib/extract/types';
import { sourceKey, type GoldenEntry } from './golden';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const same = (a: number | null | undefined, b: number | null) => a !== null && a !== undefined && b !== null && Math.abs(a - b) < 1e-9;

export interface EntryScore { id: string; field: GoldenEntry['field']; matched: boolean; correct: boolean; expected: number | null; got: number | null | undefined; note?: string; missing?: 'flagged' | 'not_returned' }
export interface FieldStats { n: number; matched: number; correct: number; accuracy: number; match_rate: number }
export interface Score {
  entries: EntryScore[];
  by_field: Record<string, FieldStats>;
  overall: FieldStats;
  skipped_pending: string[];
  /** Known plans the extractor did not deliver: flagged missing, or silently absent. Each is also a failed entry. */
  missing_known_plans: { id: string; how: 'flagged' | 'not_returned' }[];
}

function matchApi(e: GoldenEntry, recs: ApiRecord[]): ApiRecord | undefined {
  const names = [e.model!, ...(e.aliases ?? [])].map(norm);
  const cand = recs.filter((r) => names.includes(norm(r.model)));
  if (!cand.length) return undefined;
  if (e.tier_keywords?.length) {
    const kws = e.tier_keywords.map((k) => k.toLowerCase());
    return cand.find((r) => r.tier && kws.some((k) => r.tier!.toLowerCase().includes(k)));
  }
  return cand.find((r) => !r.tier) ?? cand[0];
}

function matchPlan(e: GoldenEntry, recs: PlanRecord[]): PlanRecord | undefined {
  const names = [e.product!, ...(e.aliases ?? [])].map(norm);
  const sameName = recs.filter((r) => names.includes(norm(r.product)));
  const exact = sameName.find((r) => r.billing === e.billing);
  if (exact) return exact;
  // A plan printed with a single price and no billing wording (e.g. Free) may come back with billing null: accept it for monthly golden entries.
  return e.billing === 'monthly' && sameName.length === 1 && sameName[0].billing === null ? sameName[0] : undefined;
}

export function score(entries: GoldenEntry[], outputs: Record<string, ExtractOutput | undefined>): Score {
  const verified = entries.filter((e) => e.status === 'verified');
  const scored: EntryScore[] = verified.map((e) => {
    const out = outputs[sourceKey(e)];
    const base = { id: e.id, field: e.field, expected: e.value };
    if (!out) return { ...base, matched: false, correct: false, got: undefined, note: 'no valid output for source' };
    if (e.kind === 'api') {
      const r = matchApi(e, out.records as ApiRecord[]);
      if (!r) return { ...base, matched: false, correct: false, got: undefined, note: 'no matching record' };
      const got = e.field === 'input_per_1m' ? r.input_usd_per_1m : r.output_usd_per_1m;
      return { ...base, matched: true, correct: same(got, e.value), got };
    }
    const r = matchPlan(e, out.records as PlanRecord[]);
    if (!r) return { ...base, matched: false, correct: false, got: undefined, missing: 'not_returned', note: 'MISSING known plan: not returned and not flagged' };
    // A known plan the extractor says it cannot find is a failure, never a pass or a silent skip.
    if (r.missing) return { ...base, matched: false, correct: false, got: undefined, missing: 'flagged', note: 'MISSING known plan: extractor flagged it missing' };
    return { ...base, matched: true, correct: same(r.price, e.value) && r.currency === e.currency, got: r.price, note: r.currency === e.currency ? undefined : `currency ${r.currency}` };
  });
  const stats = (xs: EntryScore[]): FieldStats => {
    const matched = xs.filter((x) => x.matched).length, correct = xs.filter((x) => x.correct).length;
    return { n: xs.length, matched, correct, accuracy: xs.length ? correct / xs.length : 0, match_rate: xs.length ? matched / xs.length : 0 };
  };
  const by_field: Record<string, FieldStats> = {};
  for (const f of new Set(scored.map((s) => s.field))) by_field[f] = stats(scored.filter((s) => s.field === f));
  return { entries: scored, by_field, overall: stats(scored), skipped_pending: entries.filter((e) => e.status !== 'verified').map((e) => e.id), missing_known_plans: scored.filter((s) => s.missing).map((s) => ({ id: s.id, how: s.missing! })) };
}
