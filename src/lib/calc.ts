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
export interface Preset { id: string; callsPerDay: number; inputPerCall: number; outputPerCall: number; days: number; cacheHitRatio: number }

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

/** Plain-language presets. The assumptions are illustrative, not measurements; the page shows every number. */
export const PRESETS: Preset[] = [
  { id: 'light-chat', callsPerDay: 20, inputPerCall: 1500, outputPerCall: 500, days: MONTH_DAYS, cacheHitRatio: 0 },
  { id: 'heavy-research', callsPerDay: 60, inputPerCall: 20000, outputPerCall: 2000, days: MONTH_DAYS, cacheHitRatio: 0.3 },
  { id: 'coding-agent', callsPerDay: 300, inputPerCall: 40000, outputPerCall: 1000, days: MONTH_DAYS, cacheHitRatio: 0.7 },
];
