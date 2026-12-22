import { apiPrices, plans, maxDate, type ApiPrice } from './data';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PlanRef, QuoteModel, Side } from './calc';

export interface ModelOption extends QuoteModel {}
export interface PlanOption extends PlanRef { label: string; verifiedAt: string; source: string }

const IN = 'per_1m_input_tokens';
const OUT = 'per_1m_output_tokens';
const CACHE = 'per_1m_cached_input_tokens';
const WRITE = 'per_1m_cache_write_tokens';
const BATCH_IN = 'per_1m_batch_input_tokens';
const BATCH_OUT = 'per_1m_batch_output_tokens';

type Band = 'standard' | 'long' | 'peak' | 'off_peak';

/** Band comes from tier_kind, then from the tier sentence already stored on the row. */
export function bandOf(r: ApiPrice): Band {
  if (r.tier_kind === 'peak' || r.tier_kind === 'off_peak') return r.tier_kind;
  if (r.tier_kind === 'long_context') return 'long';
  const t = r.tier ?? '';
  if (/over 100,000|above 272,000|200k tokens or more/.test(t)) return 'long';
  if (t.startsWith('peak ')) return 'peak';
  if (t.startsWith('off-peak')) return 'off_peak';
  return 'standard';
}

const priceOf = (rows: ApiPrice[], unit: string, batch: boolean): number | null => {
  const hit = rows.find((r) => r.unit === unit && (r.tier_kind === 'batch') === batch);
  return hit ? hit.price : null;
};

function sideFrom(rows: ApiPrice[]): Side | null {
  const input = priceOf(rows, IN, false);
  const output = priceOf(rows, OUT, false);
  if (input == null || output == null) return null;
  return {
    input, output,
    cacheRead: priceOf(rows, CACHE, false),
    batchInput: priceOf(rows, BATCH_IN, true),
    batchOutput: priceOf(rows, BATCH_OUT, true),
    batchCacheRead: priceOf(rows, CACHE, true),
  };
}

const optionId = (model: string, inputId: string): string => {
  if (model === 'Claude Haiku 5.5') return 'anthropic-claude-haiku-5-5';
  if (model === 'grok-4.7') return 'xai-grok-4-7';
  return inputId.replace(/-input$/, '');
};

/** One billable option per model window. Context tiers stay inside the option. Peak and off-peak stay separate. */
export function modelOptions(): ModelOption[] {
  const rows = apiPrices().filter((r) => r.currency === 'USD' && r.verified_at);
  const families = new Map<string, { rows: ApiPrice[]; bands: Map<Band, ApiPrice[]> }>();
  const order: string[] = [];
  for (const r of rows) {
    const band = bandOf(r);
    const sched = band === 'peak' || band === 'off_peak' ? band : 'context';
    const key = [r.vendor, r.model, r.effective_from ?? '', r.effective_until ?? '', sched].join('|');
    let fam = families.get(key);
    if (!fam) {
      fam = { rows: [], bands: new Map() };
      families.set(key, fam);
      order.push(key);
    }
    fam.rows.push(r);
    const g = fam.bands.get(band) ?? [];
    g.push(r);
    fam.bands.set(band, g);
  }
  const out: ModelOption[] = [];
  for (const key of order) {
    const fam = families.get(key)!;
    const [vendor, model, from, until, sched] = key.split('|');
    const standard = fam.bands.get('standard') ?? fam.bands.get('peak') ?? fam.bands.get('off_peak');
    const longRows = fam.bands.get('long');
    const primary = standard ?? longRows;
    if (!primary) continue;
    const standardSide = standard ? sideFrom(standard) : null;
    const longSide = longRows ? sideFrom(longRows) : null;
    const base = standardSide ?? longSide;
    if (!base) continue;
    const inputRow = primary.find((r) => r.unit === IN && r.tier_kind !== 'batch')!;
    const when = from ? `from ${from}` : until ? `until ${until}` : '';
    const schedLabel = sched === 'peak' ? 'peak' : sched === 'off_peak' ? 'off-peak' : '';
    const threshold = inputRow.context_threshold_tokens ?? longRows?.find((r) => r.context_threshold_tokens)?.context_threshold_tokens ?? null;
    const longTier = [...(longRows ?? []), ...(standard ?? [])].some((r) => /200k tokens or more/.test(r.tier ?? ''));
    out.push({
      id: optionId(model, inputRow.id),
      label: `${vendor} ${model}${schedLabel ? ` (${schedLabel})` : ''}${when ? ` [${when}]` : ''}`,
      verifiedAt: maxDate(fam.rows)!,
      source: inputRow.source_url,
      standard: standardSide ?? longSide!,
      long: standardSide && longSide ? longSide : null,
      threshold: standardSide && longSide ? threshold : null,
      cmp: standardSide && longSide ? (longTier ? 'gte' : 'gt') : null,
      withinLabel: vendor === 'OpenAI' && !!(standardSide && longSide),
      stackCacheOnBatch: vendor === 'Anthropic',
      cacheWriteListed: fam.rows.some((r) => r.unit === WRITE),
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
export const STATIC_MODEL_IDS = ['anthropic-claude-sonnet-5-5', 'openai-gpt-6-2-sol', 'deepseek-flash-offpeak', 'anthropic-claude-haiku-5-5', 'xai-grok-4-7'];
