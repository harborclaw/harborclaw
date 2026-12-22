// Pure core of `npm run radar:apply`: diff extracted records against data/*.json and build the updated rows.
// No file access, no model calls, no printing. The CLI (scripts/radar-apply.ts) wires it to disk and the extractor.
import type { ApiRecord, PlanRecord } from './extract/types';

export interface Row { id: string; price: number; source_url: string; observed_at: string; verified_at: string; verification: string; confidence: string; [k: string]: unknown }
export interface ApiRow extends Row { vendor: string; model: string; unit: string; tier?: string }
export interface PlanRow extends Row { vendor: string; product: string; billing: string; period: string; currency: string; price_total?: number }
export type PlanFound = PlanRecord & { price_total?: number };

export interface Change { file: 'api-pricing' | 'plans'; id: string; label: string; old: number; new: number; source_url: string; price_total?: { old: number; new: number } }
export interface Diff {
  changes: Change[];
  /** Known plan ids (product, billing) the extractor did not deliver or flagged missing. */
  missing_known_plans: string[];
  /** Known API record ids (model, tier, unit) the extractor did not deliver. */
  missing_known_models: string[];
  /** Cases the tool will not decide alone (several candidates, annual total that must move with the price). */
  ambiguous: string[];
  /** Validation problems (currency mismatch and similar). */
  problems: string[];
  /** Extracted records that match no existing row (new models or plans). Counted only; a human adds them. */
  unmatched: number;
  unchanged: number;
}
const empty = (): Diff => ({ changes: [], missing_known_plans: [], missing_known_models: [], ambiguous: [], problems: [], unmatched: 0, unchanged: 0 });

export const norm = (s: string | null | undefined): string => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
type PriceField = 'input_usd_per_1m' | 'output_usd_per_1m';
// The extractor record has only standard input and output. Cache, batch, and write rows are not "missing" when it omits them.
const priceField = (unit: string): PriceField | undefined => (unit === 'per_1m_input_tokens' ? 'input_usd_per_1m' : unit === 'per_1m_output_tokens' ? 'output_usd_per_1m' : undefined);

export function diffApi(rows: ApiRow[], recs: ApiRecord[], sourceUrl: string): Diff {
  const d = empty();
  const ours = rows.filter((r) => r.source_url === sourceUrl && priceField(r.unit));
  const byKey = new Map<string, ApiRow[]>();
  for (const r of ours) { const k = `${norm(r.model)}|${norm(r.tier)}|${r.unit}`; byKey.set(k, [...(byKey.get(k) ?? []), r]); }
  const matched = new Set<ApiRecord>();
  for (const [k, group] of byKey) {
    const [model, tier, unit] = k.split('|');
    const found = recs.filter((x) => norm(x.model) === model && norm(x.tier) === tier);
    const prices = found.map((x) => x[priceField(unit)!]);
    if (!found.length || prices.some((p) => p === null)) { for (const r of group) d.missing_known_models.push(r.id); continue; }
    found.forEach((x) => matched.add(x));
    if (group.length === 1 && found.length === 1) {
      const [r] = group, p = prices[0] as number;
      if (same(r.price, p)) d.unchanged++;
      else d.changes.push({ file: 'api-pricing', id: r.id, label: `${r.vendor} ${r.model}${r.tier ? ` (${r.tier})` : ''} ${r.unit}`, old: r.price, new: p, source_url: sourceUrl });
    } else {
      const a = group.map((r) => r.price).sort((x, y) => x - y), b = (prices as number[]).slice().sort((x, y) => x - y);
      if (a.length === b.length && a.every((v, i) => same(v, b[i]))) d.unchanged += group.length;
      else d.ambiguous.push(...group.map((r) => r.id));
    }
  }
  d.unmatched = recs.filter((x) => !matched.has(x)).length;
  return d;
}

export function diffPlans(rows: PlanRow[], recs: PlanFound[], sourceUrl: string): Diff {
  const d = empty();
  const ours = rows.filter((r) => r.source_url === sourceUrl);
  const used = new Set<PlanFound>();
  for (const r of ours) {
    const sameName = recs.filter((x) => norm(x.product) === norm(r.product));
    let rec = sameName.find((x) => x.billing === r.billing);
    if (!rec && r.billing === 'monthly' && sameName.length === 1 && sameName[0].billing === null) rec = sameName[0];
    const id = `${r.id}`;
    if (!rec || rec.missing || rec.price === null) { d.missing_known_plans.push(id); continue; }
    used.add(rec);
    if (rec.currency !== r.currency) { d.problems.push(`${id}: currency ${rec.currency} does not match ${r.currency}`); continue; }
    const priceSame = same(r.price, rec.price);
    const totalSame = r.price_total === undefined || (rec.price_total !== undefined && same(r.price_total, rec.price_total));
    if (priceSame && totalSame) { d.unchanged++; continue; }
    if (r.price_total !== undefined && rec.price_total === undefined) { d.ambiguous.push(id); continue; } // the annual total must move with the price
    d.changes.push({
      file: 'plans', id, label: `${r.vendor} ${r.product} (${r.billing})`, old: r.price, new: rec.price, source_url: sourceUrl,
      ...(r.price_total !== undefined && rec.price_total !== undefined && !same(r.price_total, rec.price_total) ? { price_total: { old: r.price_total, new: rec.price_total } } : {}),
    });
  }
  d.unmatched = recs.filter((x) => !used.has(x) && !x.missing).length;
  return d;
}

export const hasProblem = (d: Diff): boolean => d.missing_known_plans.length + d.missing_known_models.length + d.ambiguous.length + d.problems.length > 0;

/** Rows with the changes applied: new price, observed/verified today, verification "auto", confidence medium, source_url set. Other rows are untouched. */
export function applyChanges<T extends Row>(rows: T[], changes: Change[], date: string): T[] {
  const by = new Map(changes.map((c) => [c.id, c]));
  return rows.map((r) => {
    const c = by.get(r.id);
    if (!c) return r;
    return { ...r, price: c.new, ...(c.price_total ? { price_total: c.price_total.new } : {}), source_url: c.source_url, observed_at: date, verified_at: date, verification: 'auto', confidence: 'medium' };
  });
}

export interface SourceOutcome { id: string; status: 'changed' | 'no_data_change' | 'error' | 'skipped'; records_extracted?: number; unmatched?: number; detail?: string }
export interface Summary {
  schema: 1;
  /** Ids of entries appended to data/changes.json on exit 0. */
  change_entries: string[];
  date: string;
  extractor: Record<string, string>;
  sources: SourceOutcome[];
  changes: Change[];
  missing_known_plans: { source: string; id: string }[];
  missing_known_models: { source: string; id: string }[];
  ambiguous: { source: string; id: string }[];
  no_data_change: string[];
  errors: { source: string; message: string }[];
  exit_code: 0 | 3 | 4;
  wrote: boolean;
  summary_file?: string;
}

/** 4 = a human must look (nothing is written); 0 = changes written; 3 = nothing changed. */
export function exitCodeFor(s: Pick<Summary, 'changes' | 'missing_known_plans' | 'missing_known_models' | 'ambiguous' | 'errors'>): 0 | 3 | 4 {
  if (s.errors.length || s.missing_known_plans.length || s.missing_known_models.length || s.ambiguous.length) return 4;
  return s.changes.length ? 0 : 3;
}

/** Error text must never carry page content: cap it and keep one line. */
export const safeMessage = (m: unknown): string => String(m ?? 'unknown error').replace(/\s+/g, ' ').slice(0, 160);

export interface ChangeEntry {
  id: string; vendor: string; model?: string; product?: string; change_type: 'price_change';
  price: number; previous_price: number; currency: string; unit?: string; period?: string;
  title: string; summary: string; i18n: { 'zh-tw': { title: string; summary: string } };
  source_url: string; observed_at: string; verified_at: string; verification: 'auto'; confidence: 'medium';
}

const money = (n: number, cur: string) => { const s = n < 1 ? String(n) : n.toFixed(2).replace(/\.00$/, ''); return cur === 'USD' ? `$${s}` : `${s} ${cur}`; };
const UNIT_EN: Record<string, string> = { per_1m_input_tokens: 'input', per_1m_output_tokens: 'output', per_1m_cached_input_tokens: 'cached input' };
const UNIT_ZH: Record<string, string> = { per_1m_input_tokens: '輸入', per_1m_output_tokens: '輸出', per_1m_cached_input_tokens: '快取輸入' };

/**
 * One entry per real price change, for data/changes.json. The id is stable (date + data row id + field),
 * so a second run for the same date and row can be detected and skipped by the caller.
 */
export function changeEntries(changes: Change[], rows: { 'api-pricing': ApiRow[]; plans: PlanRow[] }, date: string): ChangeEntry[] {
  return changes.map((c) => {
    const row = (c.file === 'api-pricing' ? rows['api-pricing'] : rows.plans).find((r) => r.id === c.id)!;
    const cur = String(row.currency ?? 'USD');
    const up = c.new > c.old;
    const [a, b] = [money(c.old, cur), money(c.new, cur)];
    const base = { id: `${date}-${c.id}-price`, vendor: String(row.vendor), change_type: 'price_change' as const, price: c.new, previous_price: c.old, currency: cur, source_url: c.source_url, observed_at: date, verified_at: date, verification: 'auto' as const, confidence: 'medium' as const };
    const note = 'Detected by the daily radar and extracted automatically; no person has reviewed it yet.';
    const noteZh = '由每日雷達偵測並自動擷取，尚未經人工審核。';
    if (c.file === 'api-pricing') {
      const r = row as ApiRow;
      const name = r.tier ? `${r.model} (${r.tier})` : r.model;
      return {
        ...base, model: r.model, unit: r.unit,
        title: `${r.vendor} ${name} ${UNIT_EN[r.unit] ?? r.unit} price ${up ? 'rises' : 'drops'} to ${b}`,
        summary: `${r.vendor}'s pricing page now lists ${name} ${UNIT_EN[r.unit] ?? r.unit} at ${b} per 1M tokens. Our data had ${a}. ${note}`,
        i18n: { 'zh-tw': { title: `${r.vendor} ${name} ${UNIT_ZH[r.unit] ?? r.unit}價格${up ? '調高' : '調降'}為 ${b}`, summary: `${r.vendor} 的定價頁現在標示 ${name} ${UNIT_ZH[r.unit] ?? r.unit}價格為每百萬 token ${b}，我們先前的資料是 ${a}。${noteZh}` } },
      };
    }
    const r = row as PlanRow;
    const name = r.billing === 'annual' ? `${r.product} (annual)` : r.product;
    const per = r.period === 'year' ? 'year' : 'month';
    return {
      ...base, product: r.product, period: r.period,
      title: `${r.vendor} ${name} price ${up ? 'rises' : 'drops'} to ${b} per ${per}`,
      summary: `${r.vendor}'s pricing page now lists ${name} at ${b} per ${per}. Our data had ${a}. ${note}`,
      i18n: { 'zh-tw': { title: `${r.vendor} ${r.billing === 'annual' ? `${r.product}（年繳）` : r.product} 價格${up ? '調高' : '調降'}為每${per === 'year' ? '年' : '月'} ${b}`, summary: `${r.vendor} 的定價頁現在標示 ${r.billing === 'annual' ? `${r.product}（年繳）` : r.product} 為每${per === 'year' ? '年' : '月'} ${b}，我們先前的資料是 ${a}。${noteZh}` } },
    };
  });
}
