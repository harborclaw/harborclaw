import type { Locale } from '../config/site';
import { apiPrices, formatPrice, type ApiPrice } from './data';
import { bandOf } from './calc-data';

const IN = 'per_1m_input_tokens';
const OUT = 'per_1m_output_tokens';
const CACHE = 'per_1m_cached_input_tokens';
const WRITE = 'per_1m_cache_write_tokens';
const BATCH_IN = 'per_1m_batch_input_tokens';
const BATCH_OUT = 'per_1m_batch_output_tokens';

export interface RadarModel {
  vendor: string;
  model: string;
  input: string[];
  output: string[];
  cacheRead: string[];
  cacheWrite: string[];
  batch: string[];
  condition: string[];
  verified: string;
  source: string;
}

export const radarHeaders = (lang: Locale) => lang === 'zh-tw'
  ? { vendor: '廠商', model: '模型', input: '輸入', output: '輸出', cacheRead: '快取讀取', cacheWrite: '快取寫入', batch: 'Batch', condition: '跳檔／尖離峰', verified: '驗證日', source: '來源', missing: '未記載' }
  : { vendor: 'Vendor', model: 'Model', input: 'Input', output: 'Output', cacheRead: 'Cache read', cacheWrite: 'Cache write', batch: 'Batch', condition: 'Tier / schedule', verified: 'Verified', source: 'Source', missing: 'Not listed' };

const rank: Record<string, number> = { standard: 0, long: 1, off_peak: 2, peak: 3 };

const stamp = (r: ApiPrice, lang: Locale): string => {
  const zh = lang === 'zh-tw';
  if (r.effective_until) return zh ? `到 ${r.effective_until}` : `through ${r.effective_until}`;
  if (r.effective_from) return zh ? `${r.effective_from} 起` : `from ${r.effective_from}`;
  const n = r.context_threshold_tokens;
  const b = bandOf(r);
  if (b === 'off_peak') return zh ? '離峰' : 'off-peak';
  if (b === 'peak') return zh ? '尖峰' : 'peak';
  if (b === 'long' && n === 100000) return zh ? '超過 100k' : 'over 100k';
  if (b === 'long' && n === 200000) return zh ? '200k 以上' : '200k or more';
  if (b === 'long' && n === 272000) return zh ? '超過 272k' : 'above 272k';
  if (b === 'standard' && n === 100000) return zh ? '100k 以內' : 'up to 100k';
  if (b === 'standard' && n === 200000) return zh ? '200k 以下' : 'under 200k';
  if (b === 'standard' && n === 272000) return zh ? '272k 以內' : 'up to 272k';
  return '';
};

const money = (r: ApiPrice) => formatPrice(r.price, r.currency);
const sortRows = (rows: ApiPrice[]) => [...rows].sort((a, b) => rank[bandOf(a)] - rank[bandOf(b)] || (a.cache_ttl ?? '').localeCompare(b.cache_ttl ?? '') || a.id.localeCompare(b.id));
const line = (r: ApiPrice, lang: Locale, extra = '') => [stamp(r, lang), extra, money(r)].filter(Boolean).join(' ');

const conditions = (rows: ApiPrice[], lang: Locale): string[] => {
  const zh = lang === 'zh-tw';
  const out: string[] = [];
  const n = rows.find((r) => r.context_threshold_tokens)?.context_threshold_tokens;
  if (n === 100000) out.push(zh ? '超過 100,000 token 的請求，整段以較高價格計。' : 'A prompt over 100,000 tokens is billed at the higher prices.');
  if (n === 200000) out.push(zh ? '輸入達到 200,000 token 時，請求內每個 token 都以較高價格計。' : 'At 200,000 input tokens or more, every token in the request uses the higher prices.');
  if (n === 272000) out.push(zh ? '輸入在 272,000 token 以內用短上下文價格。超過之後，該請求的輸入與輸出都用長上下文價格。' : 'Up to 272,000 input tokens uses the short rates. Above that, long rates apply to every input and output token in the request.');
  if (rows.some((r) => r.schedule?.kind === 'peak')) {
    const s = rows.find((r) => r.schedule?.kind === 'peak')!.schedule!;
    out.push(zh
      ? `尖峰 ${s.windows_utc?.join('、')} UTC，週一至週五，不含中國國定假日。`
      : `Peak ${s.windows_utc?.join(' and ')} UTC, ${s.days}, excluding ${s.excludes}.`);
  }
  if (rows.some((r) => r.schedule?.kind === 'off_peak')) out.push(zh ? '離峰：其餘時段，含週末與中國國定假日全天。' : 'Off-peak: all other hours, including weekends and Chinese public holidays in full.');
  if (rows.some((r) => r.cache_mode === 'implicit')) out.push(zh ? '快取模式：只列出隱式快取。' : 'Cache mode: implicit caching only.');
  if (rows.some((r) => r.reasoning_billing === 'included_in_output')) out.push(zh ? '思考 token 計入輸出價格。' : 'Thinking tokens are included in the output price.');
  return out;
};

/** One display row per model. Prices the vendor page does not list stay an empty array. */
export function radarModels(lang: Locale): RadarModel[] {
  const rows = apiPrices().filter((r) => r.verified_at);
  const groups = new Map<string, ApiPrice[]>();
  const order: string[] = [];
  for (const r of rows) {
    const key = `${r.vendor}|${r.model}`;
    if (!groups.has(key)) { groups.set(key, []); order.push(key); }
    groups.get(key)!.push(r);
  }
  return order.map((key) => {
    const g = groups.get(key)!;
    const [vendor, model] = key.split('|');
    const batchKeys = [...new Set(g.filter((r) => r.unit === BATCH_IN).map((r) => `${r.tier ?? ''}|${r.effective_from ?? ''}|${r.effective_until ?? ''}`))];
    const batch = batchKeys.map((k) => {
      const [tier, from, until] = k.split('|');
      const match = (r: ApiPrice) => (r.tier ?? '') === tier && (r.effective_from ?? '') === from && (r.effective_until ?? '') === until;
      const inp = g.find((r) => r.unit === BATCH_IN && match(r));
      const outp = g.find((r) => r.unit === BATCH_OUT && match(r));
      const cache = g.find((r) => r.unit === CACHE && r.tier_kind === 'batch' && match(r));
      if (!inp || !outp) return '';
      const head = stamp(inp, lang);
      const cached = cache ? (lang === 'zh-tw' ? `，快取讀取 ${money(cache)}` : `, cached ${money(cache)}`) : '';
      return `${head ? `${head} ` : ''}${lang === 'zh-tw' ? '輸入' : 'in'} ${money(inp)} / ${lang === 'zh-tw' ? '輸出' : 'out'} ${money(outp)}${cached}`;
    }).filter(Boolean);
    const dates = [...new Set(g.map((r) => r.verified_at))].sort();
    return {
      vendor, model,
      input: sortRows(g.filter((r) => r.unit === IN)).map((r) => line(r, lang)),
      output: sortRows(g.filter((r) => r.unit === OUT)).map((r) => line(r, lang)),
      cacheRead: sortRows(g.filter((r) => r.unit === CACHE && r.tier_kind !== 'batch')).map((r) => line(r, lang)),
      cacheWrite: sortRows(g.filter((r) => r.unit === WRITE && r.tier_kind !== 'batch')).map((r) => line(r, lang, r.cache_ttl ?? '')),
      batch,
      condition: conditions(g, lang),
      verified: dates.join(', '),
      source: g[0].source_url,
    };
  });
}
