import type { Locale } from '../config/site';
import { assertSameKeys, exact } from '../lib/locale-text';

export interface CalcText {
  intro: string;
  models: string; modelsHint: string; maxModels: string;
  calls: string; inTokens: string; outTokens: string; cacheRatio: string; batchNow: string; daysNote: string;
  presets: string; presetApply: string; presetNames: Record<string, string>; presetDescs: Record<string, string>;
  assumptions: { name: string; calls: string; inCall: string; outCall: string; days: string; monthlyIn: string; monthlyOut: string; cache: string; batch: string; note: string };
  results: string; resultsCols: { model: string; list: string; effective: string; vsLow: string; vsPro: string; verified: string; source: string };
  notes: Record<string, string>;
  listCol: string; effCol: string; lowest: string; missing: string; sortLabel: string; sortEff: string; sortList: string;
  gaps: string; seat: string; seatLine: string; noBreakEven: string; wallNote: string;
  priceOnly: string;
  cups: string; coffeeLink: string;
  staticTitle: string; needsJs: string; verified: string; source: string; perMonth: string;
}

const notesEn: Record<string, string> = {
  tier: 'tier jump',
  within: 'within the threshold',
  cache_read: 'cache read',
  cache_read_missing: 'cache read Not listed',
  batch: 'batch',
  batch_missing: 'batch Not listed',
  cache_write_skipped: 'cache write not applied',
  cache_write_missing: 'cache write Not listed',
};
const notesZh: Record<string, string> = {
  tier: '跳檔',
  within: '門檻以內',
  cache_read: '快取讀取',
  cache_read_missing: '快取讀取未記載',
  batch: 'Batch',
  batch_missing: 'Batch 未記載',
  cache_write_skipped: '未計快取寫入',
  cache_write_missing: '快取寫入未記載',
};

const en: CalcText = {
  intro: 'Estimate list and effective monthly API cost for 1 to 6 models. Effective applies a verified cache-read price and a verified Batch price only. A field the vendor page does not list stays at the list price and is marked Not listed. It is not zero. Plain arithmetic in your browser: no AI, no network calls, nothing is sent anywhere.',
  models: 'Models (pick 1 to 6)', modelsHint: 'Only entries marked verified in the radar data are listed.', maxModels: 'Six models selected. Clear one to pick another.',
  calls: 'Calls per day', inTokens: 'Input tokens per call', outTokens: 'Output tokens per call', cacheRatio: 'Cache-read share of input', batchNow: 'Batch share from the selected scenario', daysNote: 'Counted over 30 days.',
  presets: 'Start from a scenario', presetApply: 'Use this scenario',
  presetNames: {
    'solo-chat': 'Solo daily', docs: 'Read documents', coding: 'Coding agent', 'coding-batch': 'Coding agent, half overnight', 'long-context': 'Long context', wall: 'Quota wall',
    'light-chat': 'Light daily chat', 'heavy-research': 'Heavy research', 'coding-agent': 'Coding agent',
  },
  presetDescs: {
    'solo-chat': '25 calls a day, 2,000 in and 600 out, cache read 10%.',
    docs: '20 calls a day, 30,000 in and 1,500 out, cache read 50%.',
    coding: '150 calls a day, 25,000 in and 800 out, cache read 75%.',
    'coding-batch': 'Same tokens as coding. Half of them use Batch.',
    'long-context': '4 calls a day, 250,000 in and 4,000 out, cache read 20%.',
    wall: 'Same token counts as coding. Published monthly seats are a position only.',
    'light-chat': 'A few short questions a day.',
    'heavy-research': 'Long documents in, long answers out.',
    'coding-agent': 'An agent that re-reads a large codebase on every step.',
  },
  assumptions: {
    name: 'Scenario', calls: 'Calls per day', inCall: 'Input tokens per call', outCall: 'Output tokens per call', days: 'Days', monthlyIn: 'Input tokens per month', monthlyOut: 'Output tokens per month', cache: 'Cache-read share', batch: 'Batch share',
    note: 'These are illustrative assumptions, not a measured bill. List is the verified standard price for the tier this call lands on. Effective applies a verified cache-read price and a verified Batch price when that share is above zero. Cache write is not in the bill: these scenarios set no write volume. Where a price is absent, the cell says Not listed and that part stays at list.',
  },
  results: 'List and effective cost per month (USD)',
  resultsCols: { model: 'Model', list: 'List', effective: 'Effective', vsLow: 'Vs lowest', vsPro: 'Vs Claude Pro', verified: 'Verified', source: 'Source' },
  notes: notesEn,
  listCol: 'List', effCol: 'Effective', lowest: 'lowest', missing: 'Not listed', sortLabel: 'Sort rows', sortEff: 'Sort by effective', sortList: 'Sort by list',
  gaps: 'Not listed on the selected rows: {detail}',
  seat: 'Compare the lowest effective row with a published monthly seat',
  seatLine: 'Effective {api}/month ({model}) next to {plan} at {planPrice}/month: {delta}.',
  noBreakEven: 'Usage caps are not published. This is not a break-even.',
  wallNote: 'The wall scenario uses the same token counts as coding. Published consumer monthly seats are a position only. They are not converted into tokens.',
  priceOnly: 'Price only. This compares published prices and nothing else. Subscription usage limits are not published as hard numbers, so the comparison ignores rate limits and caps. Where a cache or Batch price is absent, the effective monthly cost stays at the list price and the result says Not listed.',
  cups: 'The difference below that seat is about {n} cups of Americano ({cup} each).', coffeeLink: 'Coffee page',
  staticTitle: 'Scenarios at a glance', needsJs: 'The interactive calculator needs JavaScript. The table below shows list and effective monthly cost for each scenario, including models with a published tier jump.', verified: 'verified', source: 'source', perMonth: 'per month',
};
const zh: CalcText = {
  intro: '估算 1 到 6 個模型的牌價與有效月費。有效月費只套用已驗證的快取讀取與 Batch。官方頁面沒有的欄位維持牌價，並標成未記載，不是 0。純算術，在你的瀏覽器裡執行：沒有 AI、不連網、不會傳送任何資料。',
  models: '模型（選 1 到 6 個）', modelsHint: '只列出雷達資料中標示為已驗證的項目。', maxModels: '已選滿 6 個。取消一個才能再選。',
  calls: '每天呼叫次數', inTokens: '每次輸入 token', outTokens: '每次輸出 token', cacheRatio: '輸入裡的快取讀取比例', batchNow: 'Batch 比例來自所選情境', daysNote: '以 30 天計算。',
  presets: '從情境開始', presetApply: '套用這個情境',
  presetNames: {
    'solo-chat': '一人日常', docs: '讀文件', coding: '寫程式 agent', 'coding-batch': '同一 agent，一半可過夜', 'long-context': '長上下文', wall: '撞牆對照',
    'light-chat': '輕度日常聊天', 'heavy-research': '重度研究', 'coding-agent': '寫程式的 agent',
  },
  presetDescs: {
    'solo-chat': '每天 25 次，輸入 2,000、輸出 600，快取讀取 10%。',
    docs: '每天 20 次，輸入 30,000、輸出 1,500，快取讀取 50%。',
    coding: '每天 150 次，輸入 25,000、輸出 800，快取讀取 75%。',
    'coding-batch': '與寫程式相同的 token，其中一半走 Batch。',
    'long-context': '每天 4 次，輸入 250,000、輸出 4,000，快取讀取 20%。',
    wall: 'token 用量與寫程式相同。已公開的個人月繳座位只作位置。',
    'light-chat': '每天問幾個簡短的問題。',
    'heavy-research': '丟進長文件，得到長回答。',
    'coding-agent': '每一步都重讀大型程式碼庫的 agent。',
  },
  assumptions: {
    name: '情境', calls: '每天次數', inCall: '每次輸入 token', outCall: '每次輸出 token', days: '天數', monthlyIn: '每月輸入 token', monthlyOut: '每月輸出 token', cache: '快取讀取比例', batch: 'Batch 比例',
    note: '這些是示意用的假設，不是實測帳單。牌價是這次呼叫所落區間的已驗證標準價。有效月費只在該比例大於零、且有已驗證價格時套用快取讀取與 Batch。這些情境沒有快取寫入量，所以不計快取寫入。沒有價格的欄位標成未記載，該部分維持牌價。',
  },
  results: '每月牌價與有效月費（USD）',
  resultsCols: { model: '模型', list: '牌價', effective: '有效月費', vsLow: '對比最低', vsPro: '對比 Claude Pro', verified: '驗證日', source: '來源' },
  notes: notesZh,
  listCol: '牌價', effCol: '有效', lowest: '最低', missing: '未記載', sortLabel: '排序', sortEff: '依有效月費排序', sortList: '依牌價排序',
  gaps: '所選列未記載：{detail}',
  seat: '用最低有效月費對照一個已公開的月繳座位',
  seatLine: '有效月費 {api}/月（{model}），並排 {plan} 每月 {planPrice}：{delta}。',
  noBreakEven: '上限未公開，這不是損益兩平。',
  wallNote: '撞牆情境的 token 用量與寫程式相同。已公開的個人月繳座位只作位置，不換算成 token。',
  priceOnly: '只比價格。這裡只比較已公開的價格。訂閱方案的用量上限沒有以明確數字公開，所以這個比較忽略速率限制與上限。快取或 Batch 未記載時，有效月費維持牌價，結果標成未記載。',
  cups: '低於該座位的差額大約是 {n} 杯美式（每杯 {cup}）。', coffeeLink: '咖啡頁',
  staticTitle: '情境一覽', needsJs: '互動式計算機需要 JavaScript。下表列出每個情境的牌價與有效月費，其中包含有公開跳檔的模型。', verified: '驗證日', source: '來源', perMonth: '每月',
};
const notesJa: Record<string, string> = {
  tier: '段階の切り替え',
  within: 'しきい値以内',
  cache_read: 'キャッシュ読み取り',
  cache_read_missing: 'キャッシュ読み取りは記載なし',
  batch: 'バッチ',
  batch_missing: 'バッチは記載なし',
  cache_write_skipped: 'キャッシュ書き込みは未計上',
  cache_write_missing: 'キャッシュ書き込みは記載なし',
};
const ja: CalcText = {
  intro: '1から6個のモデルについて、リスト価格と実質月額を見積もります。実質月額に入るのは、検証済みのキャッシュ読み取りと、検証済みのバッチだけです。ベンダーのページにない欄はリスト価格のまま、記載なしと出ます。0ではありません。計算はブラウザの中だけです。AI は使わず、通信せず、何も送りません。',
  models: 'モデル（1から6個）', modelsHint: 'レーダーで検証済みの行だけが出ます。', maxModels: '6個までです。1つ外すと、別のモデルを選べます。',
  calls: '1日の呼び出し回数', inTokens: '1回の入力トークン', outTokens: '1回の出力トークン', cacheRatio: '入力のうちのキャッシュ読み取り比率', batchNow: 'バッチ比率は選んだシナリオから', daysNote: '30日で数えます。',
  presets: 'シナリオから始める', presetApply: 'このシナリオを使う',
  presetNames: {
    'solo-chat': 'ひとりの日常', docs: '文書を読む', coding: 'コーディングエージェント', 'coding-batch': '同じエージェント、半分は夜間バッチ', 'long-context': '長いコンテキスト', wall: '上限の壁',
    'light-chat': '軽い日常のチャット', 'heavy-research': '重い調査', 'coding-agent': 'コーディングエージェント',
  },
  presetDescs: {
    'solo-chat': '1日25回。入力 2,000、出力 600。キャッシュ読み取り比率 10%。',
    docs: '1日20回。入力 30,000、出力 1,500。キャッシュ読み取り比率 50%。',
    coding: '1日150回。入力 25,000、出力 800。キャッシュ読み取り比率 75%。',
    'coding-batch': 'コーディングと同じトークン。半分はバッチです。',
    'long-context': '1日4回。入力 250,000、出力 4,000。キャッシュ読み取り比率 20%。',
    wall: 'トークン量はコーディングと同じ。公開されている個人の月額シートは、位置を示すだけです。',
    'light-chat': '1日に短い質問を数回。',
    'heavy-research': '長い文書を入れ、長い答えを受け取る。',
    'coding-agent': '毎ステップで大きなコードベースを読み直すエージェント。',
  },
  assumptions: {
    name: 'シナリオ', calls: '1日の回数', inCall: '1回の入力トークン', outCall: '1回の出力トークン', days: '日数', monthlyIn: '月間の入力トークン', monthlyOut: '月間の出力トークン', cache: 'キャッシュ読み取り比率', batch: 'バッチ比率',
    note: 'これは説明のための仮定で、実測の請求ではありません。リスト価格は、この呼び出しが落ちる段階の検証済み標準価格です。実質月額は、その比率がゼロより大きく、検証済みの価格があるときだけ、キャッシュ読み取りとバッチを適用します。これらのシナリオにキャッシュ書き込み量はないので、キャッシュ書き込みは入りません。価格がない欄は記載なしとし、その部分はリスト価格のままです。',
  },
  results: '月額のリスト価格と実質月額（USD）',
  resultsCols: { model: 'モデル', list: 'リスト価格', effective: '実質月額', vsLow: '最安との差', vsPro: 'Claude Pro との差', verified: '検証日', source: '出典' },
  notes: notesJa,
  listCol: 'リスト価格', effCol: '実質', lowest: '最安', missing: '記載なし', sortLabel: '並べ替え', sortEff: '実質月額で並べる', sortList: 'リスト価格で並べる',
  gaps: '選んだ行で記載なし：{detail}',
  seat: 'いちばん低い実質月額を、公開されている月額シートと並べる',
  seatLine: '実質月額 {api}/月（{model}）。{plan} は {planPrice}/月。差は {delta}。',
  noBreakEven: '利用上限は公開されていません。これは損益分岐ではありません。',
  wallNote: '上限の壁は、コーディングと同じトークン量です。公開されている個人の月額シートは位置を示すだけで、トークンには換算しません。',
  priceOnly: '価格だけを比べます。公開されている価格以外は見ていません。サブスクリプションの利用上限は確定した数字で公開されていないので、レート制限と上限はこの比較に入りません。キャッシュかバッチの価格がなければ、実質月額はリスト価格のまま、結果は記載なしです。',
  cups: 'そのシートを下回る差額は、アメリカーノ約 {n} 杯（1杯 {cup}）です。', coffeeLink: 'コーヒー',
  staticTitle: 'シナリオ一覧', needsJs: '対話式の計算機には JavaScript が必要です。下の表は各シナリオのリスト価格と実質月額です。公開されている段階の切り替えがあるモデルも含みます。', verified: '検証済み', source: '出典', perMonth: '月額',
};
export const calcText = (l: Locale): CalcText => {
  const text = exact({ en, 'zh-tw': zh, ja }, l, 'calc');
  assertSameKeys(en, text, `calc.${l}`);
  return text;
};
