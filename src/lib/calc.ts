// Pure calculator math. No DOM, no network, no LLM. Used at build time (static table) and in the browser island.
export interface ModelPrice {
  id: string;
  /** USD per 1M uncached input tokens. */
  input: number;
  /** USD per 1M output tokens. */
  output: number;
  /** USD per 1M cache-read input tokens, or null when our verified data has none. */
  cacheRead: number | null;
}
export interface Usage { inputTokens: number; outputTokens: number; cacheHitRatio: number }
export interface Cost {
  /** Unrounded USD per month. */
  usd: number;
  /** True when the cache ratio changed the result (the model has a cache-read price and the ratio is above 0). */
  cacheApplied: boolean;
}
export type ScenarioId = 'solo-chat' | 'docs' | 'coding' | 'coding-batch' | 'long-context' | 'wall';
export interface Preset { id: ScenarioId; callsPerDay: number; inputPerCall: number; outputPerCall: number; days: number; cacheHitRatio: number; batchShare: number }

export interface Side {
  input: number;
  output: number;
  cacheRead: number | null;
  batchInput: number | null;
  batchOutput: number | null;
  batchCacheRead: number | null;
}
export interface QuoteModel {
  id: string;
  label: string;
  verifiedAt: string;
  source: string;
  standard: Side;
  long: Side | null;
  threshold: number | null;
  cmp: 'gt' | 'gte' | null;
  withinLabel: boolean;
  /** True only when the vendor page says cache multipliers stack with the batch discount. */
  stackCacheOnBatch: boolean;
  cacheWriteListed: boolean;
}
export interface Workload {
  callsPerDay: number;
  inputPerCall: number;
  outputPerCall: number;
  days: number;
  cacheShare: number;
  batchShare: number;
}
export interface Quote {
  listUsd: number;
  effectiveUsd: number;
  cacheReadApplied: boolean;
  batchApplied: boolean;
  tierApplied: boolean;
  withinThreshold: boolean;
  cacheReadListed: boolean;
  cacheWriteListed: boolean;
  batchListed: boolean;
  cacheWriteApplied: false;
}

const sideOf = (m: QuoteModel, inputPerCall: number): { side: Side; tierApplied: boolean; within: boolean } => {
  if (m.long && m.threshold != null && m.cmp) {
    const over = m.cmp === 'gte' ? inputPerCall >= m.threshold : inputPerCall > m.threshold;
    if (over) return { side: m.long, tierApplied: true, within: false };
    return { side: m.standard, tierApplied: false, within: m.withinLabel };
  }
  return { side: m.standard, tierApplied: false, within: false };
};

/** Printed batch cache column wins. Otherwise stack only when input and output batch discounts match. */
const stackedCache = (s: Side): number | null => {
  if (s.batchInput == null || s.cacheRead == null || s.input <= 0 || s.batchOutput == null || s.output <= 0) return null;
  const ratio = s.batchInput / s.input;
  if (Math.abs(ratio - s.batchOutput / s.output) > 1e-9) return null;
  return s.cacheRead * ratio;
};

const piece = (inputTok: number, outputTok: number, cacheShare: number, inputPrice: number, outputPrice: number, cachePrice: number | null) => {
  const hit = cachePrice != null ? clampRatio(cacheShare) : 0;
  const usd = (inputTok * (1 - hit) * inputPrice + inputTok * hit * (cachePrice ?? 0) + outputTok * outputPrice) / 1e6;
  return { usd, cacheApplied: cachePrice != null && hit > 0 && inputTok > 0 };
};

/** List uses the tier the call lands on and no cache or batch. Effective applies those only when a verified price exists. Cache write is never applied: scenarios set no write volume. */
export function quoteCost(m: QuoteModel, w: Workload): Quote {
  const calls = clampTokens(w.callsPerDay) * (Number.isFinite(w.days) && w.days > 0 ? w.days : 0);
  const inCall = clampTokens(w.inputPerCall);
  const outCall = clampTokens(w.outputPerCall);
  const inputTok = calls * inCall;
  const outputTok = calls * outCall;
  const { side, tierApplied, within } = sideOf(m, inCall);
  const list = piece(inputTok, outputTok, 0, side.input, side.output, null);
  const batchListed = side.batchInput != null && side.batchOutput != null;
  const batchShare = clampRatio(w.batchShare);
  const useBatch = batchListed && batchShare > 0;
  const cacheShare = clampRatio(w.cacheShare);
  const nonBatch = piece(inputTok * (useBatch ? 1 - batchShare : 1), outputTok * (useBatch ? 1 - batchShare : 1), cacheShare, side.input, side.output, side.cacheRead);
  const batchCache = side.batchCacheRead != null ? side.batchCacheRead : m.stackCacheOnBatch ? stackedCache(side) : null;
  const batchPart = useBatch ? piece(inputTok * batchShare, outputTok * batchShare, cacheShare, side.batchInput!, side.batchOutput!, batchCache) : { usd: 0, cacheApplied: false };
  return {
    listUsd: list.usd,
    effectiveUsd: nonBatch.usd + batchPart.usd,
    cacheReadApplied: nonBatch.cacheApplied || batchPart.cacheApplied,
    batchApplied: useBatch,
    tierApplied,
    withinThreshold: within,
    cacheReadListed: side.cacheRead != null,
    cacheWriteListed: m.cacheWriteListed,
    batchListed,
    cacheWriteApplied: false,
  };
}

/** Short codes for the result block. Missing prices stay visible even when that share is zero. */
export function quoteNotes(q: Quote): string[] {
  const n: string[] = [];
  if (q.tierApplied) n.push('tier');
  if (q.withinThreshold) n.push('within');
  if (q.cacheReadApplied) n.push('cache_read');
  if (!q.cacheReadListed) n.push('cache_read_missing');
  if (q.batchApplied) n.push('batch');
  if (!q.batchListed) n.push('batch_missing');
  n.push(q.cacheWriteListed ? 'cache_write_skipped' : 'cache_write_missing');
  return n;
}

export const MAX_MODELS = 6;
export const MONTH_DAYS = 30;

/** Non-finite, negative or missing numbers count as 0. */
export const clampTokens = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);
/** Cache-hit ratio in [0, 1]; NaN and out-of-range input are clamped. */
export const clampRatio = (r: number): number => (Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0);

/** Round to whole cents, half away from zero, tolerant of binary floating point (1.005 -> 1.01). */
export const roundUsd = (x: number): number => (Number.isFinite(x) ? Math.sign(x) * Math.round((Math.abs(x) + 1e-9) * 100) / 100 : 0);

export function monthlyCost(m: ModelPrice, u: Usage): Cost {
  const input = clampTokens(u.inputTokens), output = clampTokens(u.outputTokens), r = clampRatio(u.cacheHitRatio);
  const cacheApplied = m.cacheRead !== null && r > 0 && input > 0;
  const hit = cacheApplied ? r : 0;
  const usd = ((input * (1 - hit)) * m.input + (input * hit) * (m.cacheRead ?? 0) + output * m.output) / 1e6;
  return { usd, cacheApplied };
}

export interface Ranked { id: string; usd: number; cacheApplied: boolean }
/** Cheapest first; ties keep the order the models were given. */
export function rank(models: ModelPrice[], u: Usage): Ranked[] {
  return models
    .map((m, i) => ({ i, id: m.id, ...monthlyCost(m, u) }))
    .sort((a, b) => a.usd - b.usd || a.i - b.i)
    .map(({ id, usd, cacheApplied }) => ({ id, usd, cacheApplied }));
}

export function presetUsage(p: Preset): Usage {
  return { inputTokens: p.callsPerDay * p.inputPerCall * p.days, outputTokens: p.callsPerDay * p.outputPerCall * p.days, cacheHitRatio: p.cacheHitRatio };
}

/** Presets store cacheHitRatio; the Gemini scenarios store cacheShare. Days default to a 30-day month. */
export function workloadOf(s: { callsPerDay: number; inputPerCall: number; outputPerCall: number; cacheHitRatio?: number; cacheShare?: number; batchShare: number; days?: number }): Workload {
  return {
    callsPerDay: s.callsPerDay,
    inputPerCall: s.inputPerCall,
    outputPerCall: s.outputPerCall,
    days: s.days ?? MONTH_DAYS,
    cacheShare: s.cacheShare ?? s.cacheHitRatio ?? 0,
    batchShare: s.batchShare,
  };
}

export interface PlanRef { id: string; usdPerMonth: number }
export interface BreakEven { planId: string; planUsd: number; apiUsd: number; /** plan minus API; positive means the API is cheaper. */ saving: number }
/** Price-only comparison of one API cost against each paid monthly plan. Compares rounded cents so the text and the sign agree. */
export function breakEven(apiUsd: number, plans: PlanRef[]): BreakEven[] {
  const api = roundUsd(apiUsd);
  return plans.filter((p) => Number.isFinite(p.usdPerMonth) && p.usdPerMonth > 0)
    .map((p) => ({ planId: p.id, planUsd: p.usdPerMonth, apiUsd: api, saving: roundUsd(p.usdPerMonth - api) }))
    .sort((a, b) => a.planUsd - b.planUsd);
}

/** Whole cups the saving buys; 0 unless the saving is positive and the cup price is valid. */
export function cups(saving: number, cupUsd: number): number {
  return saving > 0 && Number.isFinite(cupUsd) && cupUsd > 0 ? Math.floor((saving + 1e-9) / cupUsd) : 0;
}

export function formatUsd(x: number): string {
  const v = roundUsd(x);
  if (x > 0 && v === 0) return '<$0.01';
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export const formatTokens = (n: number): string =>
  n >= 1e9 ? `${+(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : String(Math.round(n));

/** Six 30-day workloads. The page shows every input. Cache write volume is intentionally absent. */
export const PRESETS: Preset[] = [
  { id: 'solo-chat', callsPerDay: 25, inputPerCall: 2_000, outputPerCall: 600, days: MONTH_DAYS, cacheHitRatio: 0.1, batchShare: 0 },
  { id: 'docs', callsPerDay: 20, inputPerCall: 30_000, outputPerCall: 1_500, days: MONTH_DAYS, cacheHitRatio: 0.5, batchShare: 0 },
  { id: 'coding', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, days: MONTH_DAYS, cacheHitRatio: 0.75, batchShare: 0 },
  { id: 'coding-batch', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, days: MONTH_DAYS, cacheHitRatio: 0.75, batchShare: 0.5 },
  { id: 'long-context', callsPerDay: 4, inputPerCall: 250_000, outputPerCall: 4_000, days: MONTH_DAYS, cacheHitRatio: 0.2, batchShare: 0 },
  { id: 'wall', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, days: MONTH_DAYS, cacheHitRatio: 0.75, batchShare: 0 },
];
