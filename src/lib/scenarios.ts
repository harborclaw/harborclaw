// Scheduled-change arithmetic. List ignores cache and batch. Effective uses quoteCost.
import type { Locale } from '../config/site';
import { calcText } from '../i18n/calc';
import { exact } from './locale-text';

const copy = (lang: Locale, en: string, zhTw: string, ja: string) => exact({ en, 'zh-tw': zhTw, ja }, lang, 'scenario');
import { MONTH_DAYS, formatUsd, monthlyCost, quoteCost, quoteNotes, roundUsd, workloadOf, type QuoteModel } from './calc';
import { modelOptions } from './calc-data';
import { apiPrices, formatPrice, plans, type ApiPrice } from './data';
import { mdText } from './escape';

export const GEMINI_STEP_ID = '2026-12-21-google-gemini-3-8-flash-price-step-up';

const BEFORE_IN = 'google-gemini-3-8-flash-to-2026-12-31-input';
const BEFORE_OUT = 'google-gemini-3-8-flash-to-2026-12-31-output';
const AFTER_IN = 'google-gemini-3-8-flash-from-2027-01-01-input';
const AFTER_OUT = 'google-gemini-3-8-flash-from-2027-01-01-output';
const BEFORE_ID = 'google-gemini-3-8-flash-to-2026-12-31';
const AFTER_ID = 'google-gemini-3-8-flash-from-2027-01-01';

export interface Scenario {
  id: 'solo-chat' | 'docs' | 'coding' | 'coding-batch' | 'long-context' | 'wall';
  callsPerDay: number;
  inputPerCall: number;
  outputPerCall: number;
  cacheShare: number;
  batchShare: number;
}

/** 30-day workloads from the phase-2 checklist. `wall` matches `coding` on purpose. */
export const STEP0_SCENARIOS: readonly Scenario[] = [
  { id: 'solo-chat', callsPerDay: 25, inputPerCall: 2_000, outputPerCall: 600, cacheShare: 0.1, batchShare: 0 },
  { id: 'docs', callsPerDay: 20, inputPerCall: 30_000, outputPerCall: 1_500, cacheShare: 0.5, batchShare: 0 },
  { id: 'coding', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, cacheShare: 0.75, batchShare: 0 },
  { id: 'coding-batch', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, cacheShare: 0.75, batchShare: 0.5 },
  { id: 'long-context', callsPerDay: 4, inputPerCall: 250_000, outputPerCall: 4_000, cacheShare: 0.2, batchShare: 0 },
  { id: 'wall', callsPerDay: 150, inputPerCall: 25_000, outputPerCall: 800, cacheShare: 0.75, batchShare: 0 },
];

const NAME: Record<'en' | 'zh-tw' | 'ja', Record<Scenario['id'], string>> = {
  en: {
    'solo-chat': 'Solo daily',
    docs: 'Read documents',
    coding: 'Coding agent',
    'coding-batch': 'Coding agent, half can wait overnight',
    'long-context': 'Long context',
    wall: 'Quota wall (same usage as coding)',
  },
  'zh-tw': {
    'solo-chat': '一人日常',
    docs: '讀文件',
    coding: '寫程式 agent',
    'coding-batch': '同一 agent，一半可過夜',
    'long-context': '長上下文',
    wall: '撞牆對照（用量與寫程式相同）',
  },
  ja: {
    'solo-chat': 'ひとりの日常',
    docs: '文書を読む',
    coding: 'コーディングエージェント',
    'coding-batch': '同じエージェント、半分は夜間バッチ',
    'long-context': '長いコンテキスト',
    wall: '上限の壁（コーディングと同じ量）',
  },
};

export function scenarioUsage(s: Scenario): { inputTokens: number; outputTokens: number } {
  return {
    inputTokens: s.callsPerDay * s.inputPerCall * MONTH_DAYS,
    outputTokens: s.callsPerDay * s.outputPerCall * MONTH_DAYS,
  };
}

/** Standard list price for the month. Cache share and batch share are ignored. */
export function listBill(inputPer1M: number, outputPer1M: number, s: Scenario): number {
  const u = scenarioUsage(s);
  return monthlyCost(
    { id: 'list', input: inputPer1M, output: outputPer1M, cacheRead: null },
    { inputTokens: u.inputTokens, outputTokens: u.outputTokens, cacheHitRatio: 0 },
  ).usd;
}

/** Difference of the two rounded bills, so the row adds up. */
export function shownDelta(before: number, after: number): number {
  return roundUsd(roundUsd(after) - roundUsd(before));
}

const rowOf = (id: string): ApiPrice => {
  const row = apiPrices().find((r) => r.id === id);
  if (!row || row.currency !== 'USD' || !row.verified_at) throw new Error(`missing verified USD price row ${id}`);
  return row;
};

const optOf = (id: string): QuoteModel => {
  const row = modelOptions().find((m) => m.id === id);
  if (!row) throw new Error(`missing model option ${id}`);
  return row;
};

const millions = (n: number): string => `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;
const cell = (s: string) => mdText(s);
const tr = (cells: string[]) => `| ${cells.map(cell).join(' | ')} |`;

const PEERS: { id: string; en: string; 'zh-tw': string; ja: string }[] = [
  { id: 'openai-gpt-6-luna', en: 'gpt-6-luna (up to 272k)', 'zh-tw': 'gpt-6-luna（272,000 以內）', ja: 'gpt-6-luna（272,000 まで）' },
  { id: 'deepseek-flash-offpeak', en: 'deepseek-flash off-peak', 'zh-tw': 'deepseek-flash 離峰', ja: 'deepseek-flash オフピーク' },
  { id: 'anthropic-claude-sonnet-5-5', en: 'Claude Sonnet 5.5', 'zh-tw': 'Claude Sonnet 5.5', ja: 'Claude Sonnet 5.5' },
];

const priced = (m: QuoteModel, s: Scenario, lang: Locale): { list: string; effective: string } => {
  const q = quoteCost(m, workloadOf(s));
  const notes = quoteNotes(q).map((c) => calcText(lang).notes[c] ?? c).join(', ');
  return { list: formatUsd(q.listUsd), effective: `${formatUsd(q.effectiveUsd)} (${notes})` };
};

/** Markdown block for the Gemini Flash step-up page. Empty for every other change. */
export function geminiStepMarkdown(lang: Locale): string {
  const beforeIn = rowOf(BEFORE_IN);
  const beforeOut = rowOf(BEFORE_OUT);
  const afterIn = rowOf(AFTER_IN);
  const afterOut = rowOf(AFTER_OUT);
  if (!beforeIn.effective_until || !afterIn.effective_from) throw new Error('gemini-3.8-flash windows have no effective date');
  const before = optOf(BEFORE_ID);
  const after = optOf(AFTER_ID);
  const names = exact(NAME, lang, 'scenario names');
  const peers = PEERS.map((p) => ({ label: copy(lang, p.en, p['zh-tw'], p.ja), model: optOf(p.id) }));
  const seats = plans()
    .filter((p) => (p.segment ?? 'consumer') === 'consumer' && p.billing === 'monthly' && p.currency === 'USD' && p.price > 0)
    .sort((a, b) => a.price - b.price);
  const seatList = seats.map((p) => `${p.product} ${formatPrice(p.price, p.currency)}`).join(copy(lang, ', ', '、', '、'));

  const head = exact({
    en: ['Scenario', 'Calls/day', 'Input/call', 'Output/call', 'Input/month', 'Output/month', 'Cache share', 'Batch share', `List before (through ${beforeIn.effective_until})`, 'Effective before', `List after (from ${afterIn.effective_from})`, 'Effective after', 'List increase'],
    'zh-tw': ['情境', '每天次數', '每次輸入', '每次輸出', '每月輸入', '每月輸出', '快取比例', 'Batch 比例', `調價前牌價（到 ${beforeIn.effective_until}）`, '調價前有效月費', `調價後牌價（${afterIn.effective_from} 起）`, '調價後有效月費', '牌價月增'],
    ja: ['シナリオ', '1日の回数', '1回の入力', '1回の出力', '月間入力', '月間出力', 'キャッシュ読み取り比率', 'バッチ比率', `変更前のリスト価格（${beforeIn.effective_until} まで）`, '変更前の実質月額', `変更後のリスト価格（${afterIn.effective_from} から）`, '変更後の実質月額', 'リスト価格の月額増'],
  }, lang, 'scenario head');
  const lines = [
    copy(lang, '## Six workflows, before and after', '## 六個工作流的調價前後', '## 6つのワークフロー、変更の前と後'),
    '',
    copy(lang,
      'List is the verified standard price for the tier this call lands on. Effective applies a verified cache-read price and a verified Batch price when this scenario\'s share is above zero. Cache write is not in the bill: these scenarios set no write volume. Where a price is absent, the cell says Not listed and that part of the bill stays at list. This is not a personal measured bill.',
      '牌價是這次呼叫所落區間的已驗證標準價。有效月費只在該情境比例大於零、且站上有已驗證價格時套用快取讀取與 Batch。這些情境沒有快取寫入量，所以不計快取寫入。沒有價格的欄位標成未記載，該部分維持牌價。這不是個人實測帳單。',
      'リスト価格は、この呼び出しが落ちる段階の検証済み標準価格です。実質月額は、このシナリオの比率がゼロより大きく、検証済みの価格があるときだけ、キャッシュ読み取りとバッチを適用します。これらのシナリオにキャッシュ書き込み量はないので、キャッシュ書き込みは請求に入りません。価格がない欄は記載なしとし、その部分はリスト価格のままです。これは個人の実測した請求ではありません。'),
    '',
    tr(head),
    `| ${head.map(() => '---').join(' | ')} |`,
  ];
  for (const s of STEP0_SCENARIOS) {
    const u = scenarioUsage(s);
    const b = priced(before, s, lang);
    const a = priced(after, s, lang);
    lines.push(tr([
      names[s.id],
      String(s.callsPerDay),
      s.inputPerCall.toLocaleString('en-US'),
      s.outputPerCall.toLocaleString('en-US'),
      millions(u.inputTokens),
      millions(u.outputTokens),
      pct(s.cacheShare),
      pct(s.batchShare),
      b.list,
      b.effective,
      a.list,
      a.effective,
      formatUsd(shownDelta(listBill(beforeIn.price, beforeOut.price, s), listBill(afterIn.price, afterOut.price, s))),
    ]));
  }
  const peerHead = [copy(lang, 'Scenario', '情境', 'シナリオ'), copy(lang, 'List before', '調價前牌價', '変更前のリスト価格'), copy(lang, 'Effective before', '調價前有效月費', '変更前の実質月額'), copy(lang, 'List after', '調價後牌價', '変更後のリスト価格'), copy(lang, 'Effective after', '調價後有效月費', '変更後の実質月額'), ...peers.map((p) => p.label)];
  lines.push(
    '',
    copy(lang,
      'The next table places the same usage on other verified rows, with the same list and effective arithmetic. gpt-6-luna uses its published short-context row (up to 272,000 input tokens); 250,000 is inside that row and is marked within the threshold. deepseek-flash uses the off-peak row. Claude Sonnet 5.5 has one published row in this data. Where a price is absent, the cell says Not listed. A column shows where the price lands. It does not say which model to buy.',
      '下一張表把同一用量放到其他已驗證的列上，牌價與有效月費用同一套算式。gpt-6-luna 用已發布的短上下文列（輸入上限 272,000 token），250,000 落在這一列裡，並標成門檻以內。deepseek-flash 用離峰列。Claude Sonnet 5.5 在這份資料裡只有一列。沒有價格的欄位標成未記載。欄位只標示價格落到哪裡，不指出該買哪一個模型。',
      '次の表は、同じ使用量を他の検証済みの行に置きます。リスト価格と実質月額は同じ計算です。gpt-6-luna は公開されている短いコンテキストの行（入力 272,000 トークンまで）を使い、250,000 はその行の中なので、しきい値以内と出ます。deepseek-flash はオフピークの行です。Claude Sonnet 5.5 は、このデータでは1行だけです。価格がない欄は記載なしです。列は価格がどこに落ちるかを示すだけで、どのモデルを買うかは示しません。'),
    '',
    tr(peerHead),
    `| ${peerHead.map(() => '---').join(' | ')} |`,
  );
  for (const s of STEP0_SCENARIOS) {
    const b = priced(before, s, lang);
    const a = priced(after, s, lang);
    lines.push(tr([
      names[s.id],
      b.list,
      b.effective,
      a.list,
      a.effective,
      ...peers.map((p) => {
        const x = priced(p.model, s, lang);
        return `${x.list} / ${x.effective}`;
      }),
    ]));
  }
  lines.push(
    '',
    copy(lang,
      `The wall row uses the same token counts as coding. The list price for that usage sits next to the published consumer monthly seats (position only, not converted into tokens): ${seatList}. Per-seat team prices are on the [per-seat team plans](/${lang}/radar/#radar-team). Usage caps are not published. This is not a break-even.`,
      `撞牆列的 token 用量與寫程式列相同。同一用量的牌價，可與雷達上已驗證的個人月繳座位並排看（只作位置，不換算成 token）：${seatList}。團隊每席價格在 [團隊每席方案](/${lang}/radar/#radar-team)。上限未公開，這不是損益兩平。`,
      `上限の壁の行は、コーディングと同じトークン数です。その使用量のリスト価格を、公開されている個人の月額シートと並べます（位置を示すだけで、トークンには換算しません）：${seatList}。シートごとのチーム価格は[シートごとのチームプラン](/${lang}/radar/#radar-team)にあります。利用上限は公開されていません。これは損益分岐ではありません。`),
  );
  return lines.join('\n');
}
