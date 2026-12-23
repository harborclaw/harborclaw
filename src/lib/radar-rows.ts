import type { Locale } from '../config/site';
import { apiPrices, formatPrice, type ApiPrice } from './data';
import { bandOf } from './calc-data';
import { exact } from './locale-text';

const copy = (lang: Locale, en: string, zhTw: string, ja: string) => exact({ en, 'zh-tw': zhTw, ja }, lang, 'radar-rows');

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

const RADAR_HEADERS = {
  en: { vendor: 'Vendor', model: 'Model', input: 'Input', output: 'Output', cacheRead: 'Cache read', cacheWrite: 'Cache write', batch: 'Batch', condition: 'Tier / schedule', verified: 'Verified', source: 'Source', missing: 'Not listed' },
  'zh-tw': { vendor: '廠商', model: '模型', input: '輸入', output: '輸出', cacheRead: '快取讀取', cacheWrite: '快取寫入', batch: 'Batch', condition: '跳檔／尖離峰', verified: '驗證日', source: '來源', missing: '未記載' },
  ja: { vendor: 'ベンダー', model: 'モデル', input: '入力', output: '出力', cacheRead: 'キャッシュ読み取り', cacheWrite: 'キャッシュ書き込み', batch: 'バッチ', condition: '段階 / 時間帯', verified: '検証日', source: '出典', missing: '記載なし' },
} as const;
export const radarHeaders = (lang: Locale) => exact(RADAR_HEADERS, lang, 'radar headers');

const rank: Record<string, number> = { standard: 0, long: 1, off_peak: 2, peak: 3 };

const stamp = (r: ApiPrice, lang: Locale): string => {
  if (r.effective_until) return copy(lang, `through ${r.effective_until}`, `到 ${r.effective_until}`, `${r.effective_until} まで`);
  if (r.effective_from) return copy(lang, `from ${r.effective_from}`, `${r.effective_from} 起`, `${r.effective_from} から`);
  const n = r.context_threshold_tokens;
  const b = bandOf(r);
  if (b === 'off_peak') return copy(lang, 'off-peak', '離峰', 'オフピーク');
  if (b === 'peak') return copy(lang, 'peak', '尖峰', 'ピーク');
  if (b === 'long' && n === 100000) return copy(lang, 'over 100k', '超過 100k', '100k 超');
  if (b === 'long' && n === 200000) return copy(lang, '200k or more', '200k 以上', '200k 以上');
  if (b === 'long' && n === 272000) return copy(lang, 'above 272k', '超過 272k', '272k 超');
  if (b === 'standard' && n === 100000) return copy(lang, 'up to 100k', '100k 以內', '100k まで');
  if (b === 'standard' && n === 200000) return copy(lang, 'under 200k', '200k 以下', '200k 未満');
  if (b === 'standard' && n === 272000) return copy(lang, 'up to 272k', '272k 以內', '272k まで');
  return '';
};

const money = (r: ApiPrice) => formatPrice(r.price, r.currency);
const sortRows = (rows: ApiPrice[]) => [...rows].sort((a, b) => rank[bandOf(a)] - rank[bandOf(b)] || (a.cache_ttl ?? '').localeCompare(b.cache_ttl ?? '') || a.id.localeCompare(b.id));
const line = (r: ApiPrice, lang: Locale, extra = '') => [stamp(r, lang), extra, money(r)].filter(Boolean).join(' ');

const conditions = (rows: ApiPrice[], lang: Locale): string[] => {
  const out: string[] = [];
  const n = rows.find((r) => r.context_threshold_tokens)?.context_threshold_tokens;
  if (n === 100000) out.push(copy(lang, 'A prompt over 100,000 tokens is billed at the higher prices.', '超過 100,000 token 的請求，整段以較高價格計。', '100,000 トークンを超えるプロンプトは、全体がより高い価格になります。'));
  if (n === 200000) out.push(copy(lang, 'At 200,000 input tokens or more, every token in the request uses the higher prices.', '輸入達到 200,000 token 時，請求內每個 token 都以較高價格計。', '入力が 200,000 トークン以上になると、そのリクエストのすべてのトークンがより高い価格になります。'));
  if (n === 272000) out.push(copy(lang, 'Up to 272,000 input tokens uses the short rates. Above that, long rates apply to every input and output token in the request.', '輸入在 272,000 token 以內用短上下文價格。超過之後，該請求的輸入與輸出都用長上下文價格。', '入力 272,000 トークンまでは短いコンテキストの価格です。それを超えると、そのリクエストの入力と出力はすべて長いコンテキストの価格になります。'));
  if (rows.some((r) => r.schedule?.kind === 'peak')) {
    const s = rows.find((r) => r.schedule?.kind === 'peak')!.schedule!;
    out.push(copy(
      lang,
      `Peak ${s.windows_utc?.join(' and ')} UTC, ${s.days}, excluding ${s.excludes}.`,
      `尖峰 ${s.windows_utc?.join('、')} UTC，週一至週五，不含中國國定假日。`,
      `ピークは ${s.windows_utc?.join('、')} UTC、月曜から金曜。中国の祝日は除く。`,
    ));
  }
  if (rows.some((r) => r.schedule?.kind === 'off_peak')) out.push(copy(lang, 'Off-peak: all other hours, including weekends and Chinese public holidays in full.', '離峰：其餘時段，含週末與中國國定假日全天。', 'オフピーク：それ以外の時間。週末と中国の祝日は終日こちら。'));
  if (rows.some((r) => r.cache_mode === 'implicit')) out.push(copy(lang, 'Cache mode: implicit caching only.', '快取模式：只列出隱式快取。', 'キャッシュ：暗黙のキャッシュのみ記載。'));
  if (rows.some((r) => r.reasoning_billing === 'included_in_output')) out.push(copy(lang, 'Thinking tokens are included in the output price.', '思考 token 計入輸出價格。', '思考トークンは出力価格に含まれます。'));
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
      const cached = cache ? copy(lang, `, cached ${money(cache)}`, `，快取讀取 ${money(cache)}`, `、キャッシュ読み取り ${money(cache)}`) : '';
      return `${head ? `${head} ` : ''}${copy(lang, 'in', '輸入', '入力')} ${money(inp)} / ${copy(lang, 'out', '輸出', '出力')} ${money(outp)}${cached}`;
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
