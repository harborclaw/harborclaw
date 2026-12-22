import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Limit { name: string; value?: number; range?: { min: number; max: number }; unit: string; confidence: string }
interface Base { id: string; vendor: string; price: number; currency: string; source_url: string; observed_at: string; verified_at: string; verification: 'auto' | 'human'; confidence: string; limits?: Limit[]; notes?: string }
export interface ApiSchedule { kind: 'peak' | 'off_peak'; windows_utc?: string[]; days?: string; excludes?: string }
export interface ApiPrice extends Base {
  model: string; unit: string; tier?: string; tier_kind?: string;
  effective_from?: string; effective_until?: string; context_length?: number;
  context_threshold_tokens?: number; cache_min_tokens?: number; cache_ttl?: string;
  cache_mode?: string; reasoning_billing?: string; batch_window?: string; schedule?: ApiSchedule;
}
export interface Plan extends Base { product: string; period: string; billing: string; price_total?: number; segment?: string }
export interface Change extends Base { model?: string; product?: string; change_type: string; previous_price?: number | null; unit?: string; period?: string; effective_date?: string; title: string; summary: string; i18n?: Record<string, { title: string; summary: string }> }

function load<T>(name: string): T[] {
  return (JSON.parse(readFileSync(join(process.cwd(), 'data', `${name}.json`), 'utf8')) as { records: T[] }).records;
}

export const apiPrices = (): ApiPrice[] => load<ApiPrice>('api-pricing');
export const plans = (): Plan[] => load<Plan>('plans');
export const changes = (): Change[] => load<Change>('changes').sort((a, b) => b.observed_at.localeCompare(a.observed_at) || a.id.localeCompare(b.id));

export const maxDate = (rows: { verified_at: string }[]): string | undefined =>
  rows.map((r) => r.verified_at).sort().at(-1);

export function formatPrice(price: number, currency: string): string {
  const s = price < 1 ? String(price) : price.toFixed(2).replace(/\.00$/, '');
  return currency === 'USD' ? `$${s}` : `${s} ${currency}`;
}
