import type { Locale } from '../config/site';

export interface CalcText {
  intro: string;
  models: string; modelsHint: string; maxModels: string;
  inTokens: string; outTokens: string; cacheRatio: string;
  presets: string; presetApply: string; presetNames: Record<string, string>; presetDescs: Record<string, string>;
  assumptions: { name: string; calls: string; inCall: string; outCall: string; days: string; monthlyIn: string; monthlyOut: string; cache: string; note: string };
  results: string; resultsCols: { model: string; cost: string; verified: string; source: string };
  cacheIgnored: string; cacheNone: string;
  versus: string; priceOnly: string; apiCheaper: string; apiDearer: string; cheapest: string;
  cups: string; coffeeLink: string;
  staticTitle: string; needsJs: string; verified: string; source: string; perMonth: string;
}

const en: CalcText = {
  intro: 'Estimate the monthly API cost of 1 to 6 models from their list prices. Plain arithmetic in your browser: no AI, no network calls, nothing is sent anywhere.',
  models: 'Models (pick 1 to 6)', modelsHint: 'Only entries marked verified in the radar data are listed.', maxModels: 'Six models selected. Clear one to pick another.',
  inTokens: 'Input tokens per month', outTokens: 'Output tokens per month', cacheRatio: 'Cache-hit ratio (share of input tokens read from cache)',
  presets: 'Start from a preset', presetApply: 'Use this preset',
  presetNames: { 'light-chat': 'Light daily chat', 'heavy-research': 'Heavy research', 'coding-agent': 'Coding agent' },
  presetDescs: { 'light-chat': 'A few short questions a day.', 'heavy-research': 'Long documents in, long answers out.', 'coding-agent': 'An agent that re-reads a large codebase on every step.' },
  assumptions: { name: 'Preset', calls: 'Requests per day', inCall: 'Input tokens per request', outCall: 'Output tokens per request', days: 'Days', monthlyIn: 'Input tokens per month', monthlyOut: 'Output tokens per month', cache: 'Cache-hit ratio', note: 'These are illustrative assumptions, not measurements of anyone\'s real usage. Change the numbers above to match yours.' },
  results: 'Estimated cost per month (USD)', resultsCols: { model: 'Model', cost: 'Per month', verified: 'Verified', source: 'Source' },
  cacheIgnored: 'Cache-hit ratio ignored for: {models}. Our verified data has no cache-read price for them.', cacheNone: 'No selected model has a verified cache-read price in our data, so the cache-hit ratio has no effect.',
  versus: 'At this usage, the API costs about {api}/month ({model}) vs the {plan} plan at {planPrice}/month.',
  priceOnly: 'Price only. This compares list prices and nothing else. Subscription usage limits are not published as hard numbers, so the comparison ignores rate limits and caps; what a plan lets you do in a month may differ a lot from the token counts above.',
  apiCheaper: 'The API is cheaper by {saving}/month here.', apiDearer: 'The plan is cheaper by {saving}/month here.', cheapest: 'cheapest selected model',
  cups: 'That saving is about {n} cups of Americano ({cup} each).', coffeeLink: 'Coffee page',
  staticTitle: 'Presets at a glance', needsJs: 'The interactive calculator needs JavaScript. The table below shows what each preset costs on three example models.', verified: 'verified', source: 'source', perMonth: 'per month',
};
const zh: CalcText = {
  intro: '用牌價估算 1 到 6 個模型的每月 API 費用。純算術，在你的瀏覽器裡執行：沒有 AI、不連網、不會傳送任何資料。',
  models: '模型（選 1 到 6 個）', modelsHint: '只列出雷達資料中標示為已驗證的項目。', maxModels: '已選滿 6 個。取消一個才能再選。',
  inTokens: '每月輸入 token 數', outTokens: '每月輸出 token 數', cacheRatio: '快取命中率（輸入 token 中從快取讀取的比例）',
  presets: '從預設情境開始', presetApply: '套用這個情境',
  presetNames: { 'light-chat': '輕度日常聊天', 'heavy-research': '重度研究', 'coding-agent': '寫程式的 agent' },
  presetDescs: { 'light-chat': '每天問幾個簡短的問題。', 'heavy-research': '丟進長文件，得到長回答。', 'coding-agent': '每一步都重讀大型程式碼庫的 agent。' },
  assumptions: { name: '情境', calls: '每天請求數', inCall: '每次輸入 token', outCall: '每次輸出 token', days: '天數', monthlyIn: '每月輸入 token', monthlyOut: '每月輸出 token', cache: '快取命中率', note: '這些是示意用的假設，不是任何人實際用量的量測。請依你的情況修改上面的數字。' },
  results: '預估每月費用（USD）', resultsCols: { model: '模型', cost: '每月', verified: '驗證日', source: '來源' },
  cacheIgnored: '下列模型忽略快取命中率：{models}。我們的已驗證資料沒有它們的快取讀取價。', cacheNone: '所選模型在我們的資料中都沒有已驗證的快取讀取價，所以快取命中率沒有影響。',
  versus: '以這個用量計算，API 約 {api}/月（{model}），對比 {plan} 方案每月 {planPrice}。',
  priceOnly: '只比價格。這裡只比較牌價，沒有別的。訂閱方案的用量上限沒有以明確數字公開，所以這個比較忽略速率限制與上限；方案一個月實際能讓你做的事，可能和上面的 token 數差很多。',
  apiCheaper: '這裡 API 每月便宜 {saving}。', apiDearer: '這裡方案每月便宜 {saving}。', cheapest: '所選最便宜的模型',
  cups: '這筆差額大約是 {n} 杯美式（每杯 {cup}）。', coffeeLink: '咖啡頁',
  staticTitle: '預設情境一覽', needsJs: '互動式計算機需要 JavaScript。下表列出每個情境在三個範例模型上的費用。', verified: '驗證日', source: '來源', perMonth: '每月',
};
export const calcText = (l: Locale): CalcText => (l === 'zh-tw' ? zh : en);
