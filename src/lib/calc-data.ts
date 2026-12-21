import { apiPrices, plans, maxDate } from './data';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ModelPrice, PlanRef } from './calc';

export interface ModelOption extends ModelPrice { label: string; verifiedAt: string; source: string }
export interface PlanOption extends PlanRef { label: string; verifiedAt: string; source: string }

const CACHE_UNIT = 'per_1m_cached_input_tokens';

/** One option per (vendor, model, tier, effective window) that has both an input and an output price. Verified = has a verified_at date. */
export function modelOptions(): ModelOption[] {
  const rows = apiPrices().filter((r) => r.currency === 'USD' && r.verified_at);
  const keys = [...new Set(rows.map((r) => [r.vendor, r.model, r.tier ?? '', r.effective_from ?? '', r.effective_until ?? ''].join('|')))];
  const out: ModelOption[] = [];
  for (const k of keys) {
    const [vendor, model, tier, from, until] = k.split('|');
    const g = rows.filter((r) => r.vendor === vendor && r.model === model && (r.tier ?? '') === tier && (r.effective_from ?? '') === from && (r.effective_until ?? '') === until);
    const inp = g.find((r) => r.unit === 'per_1m_input_tokens'), o = g.find((r) => r.unit === 'per_1m_output_tokens'), c = g.find((r) => r.unit === CACHE_UNIT);
    if (!inp || !o) continue;
    const when = from ? `from ${from}` : until ? `until ${until}` : '';
    out.push({
      id: inp.id.replace(/-input$/, ''), label: `${vendor} ${model}${tier ? ` (${tier})` : ''}${when ? ` [${when}]` : ''}`,
      input: inp.price, output: o.price, cacheRead: c ? c.price : null,
      verifiedAt: maxDate(g)!, source: inp.source_url,
    });
  }
  return out;
}

/** Consumer plans billed monthly with a price above 0. Annual rows are excluded so the comparison is month to month. */
export function planOptions(): PlanOption[] {
  return plans().filter((p) => p.segment === 'consumer' && p.billing === 'monthly' && p.currency === 'USD' && p.price > 0 && p.verified_at)
    .map((p) => ({ id: p.id, label: p.product, usdPerMonth: p.price, verifiedAt: p.verified_at, source: p.source_url }));
}

/** The Americano tier price (one cup = one month at the monthly price; the annual pass is 10 of them). */
export function cupPrice(): number {
  const tiers = (JSON.parse(readFileSync(join(process.cwd(), 'data', 'coffee.json'), 'utf8')) as { tiers: { id: string; price_monthly: number }[] }).tiers;
  return tiers.find((t) => t.id === 'americano')!.price_monthly;
}

/** Preferred models for the static table: a mid-price, a flagship and a cheap one, if present. */
export const STATIC_MODEL_IDS = ['anthropic-claude-sonnet-5-5', 'openai-gpt-6-2-sol', 'deepseek-flash-offpeak'];
