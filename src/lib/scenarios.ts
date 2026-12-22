// Step 0 list-price arithmetic for one scheduled change. No cache, no batch, no LLM.
import type { Locale } from '../config/site';
import { MONTH_DAYS, formatUsd, monthlyCost, roundUsd } from './calc';
import { apiPrices, formatPrice, plans, type ApiPrice } from './data';
import { mdText } from './escape';

export const GEMINI_STEP_ID = '2026-12-21-google-gemini-3-8-flash-price-step-up';

const BEFORE_IN = 'google-gemini-3-8-flash-to-2026-12-31-input';
const BEFORE_OUT = 'google-gemini-3-8-flash-to-2026-12-31-output';
const AFTER_IN = 'google-gemini-3-8-flash-from-2027-01-01-input';
const AFTER_OUT = 'google-gemini-3-8-flash-from-2027-01-01-output';

export interface Scenario {
  id: 'solo-chat' | 'docs' | 'coding' | 'coding-batch' | 'long-context' | 'wall';
  callsPerDay: number;
  inputPerCall: number;
  outputPerCall: number;
  /** Shown on the page. Not applied to the bill. */
  cacheShare: number;
  /** Shown on the page. Not applied to the bill. */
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

const NAME: Record<'en' | 'zh-tw', Record<Scenario['id'], string>> = {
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

const millions = (n: number): string => `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;
const cell = (s: string) => mdText(s);
const tr = (cells: string[]) => `| ${cells.map(cell).join(' | ')} |`;

const PEERS: { input: string; output: string; en: string; 'zh-tw': string }[] = [
  { input: 'openai-gpt-6-luna-input', output: 'openai-gpt-6-luna-output', en: 'gpt-6-luna (up to 272k)', 'zh-tw': 'gpt-6-luna（272,000 以內）' },
  { input: 'deepseek-flash-offpeak-input', output: 'deepseek-flash-offpeak-output', en: 'deepseek-flash off-peak', 'zh-tw': 'deepseek-flash 離峰' },
  { input: 'anthropic-claude-sonnet-5-5-input', output: 'anthropic-claude-sonnet-5-5-output', en: 'Claude Sonnet 5.5', 'zh-tw': 'Claude Sonnet 5.5' },
];

/** Markdown block for the Gemini Flash step-up page. Empty for every other change. */
export function geminiStepMarkdown(lang: Locale): string {
  const beforeIn = rowOf(BEFORE_IN);
  const beforeOut = rowOf(BEFORE_OUT);
  const afterIn = rowOf(AFTER_IN);
  const afterOut = rowOf(AFTER_OUT);
  if (!beforeIn.effective_until || !afterIn.effective_from) throw new Error('gemini-3.8-flash windows have no effective date');
  const names = lang === 'zh-tw' ? NAME['zh-tw'] : NAME.en;
  const zh = lang === 'zh-tw';
  const peers = PEERS.map((p) => ({ label: zh ? p['zh-tw'] : p.en, input: rowOf(p.input).price, output: rowOf(p.output).price }));
  const seats = plans()
    .filter((p) => (p.segment ?? 'consumer') === 'consumer' && p.billing === 'monthly' && p.currency === 'USD' && p.price > 0)
    .sort((a, b) => a.price - b.price);
  const seatList = seats.map((p) => `${p.product} ${formatPrice(p.price, p.currency)}`).join(zh ? '、' : ', ');

  const head = zh
    ? ['情境', '每天次數', '每次輸入', '每次輸出', '每月輸入', '每月輸出', '快取假設（未套用）', 'Batch 假設（未套用）', `調價前（到 ${beforeIn.effective_until}）`, `調價後（${afterIn.effective_from} 起）`, '月增差額']
    : ['Scenario', 'Calls/day', 'Input/call', 'Output/call', 'Input/month', 'Output/month', 'Cache assumption (not applied)', 'Batch assumption (not applied)', `Before (through ${beforeIn.effective_until})`, `After (from ${afterIn.effective_from})`, 'Monthly increase'];
  const lines = [
    zh ? '## 六個工作流的調價前後' : '## Six workflows, before and after',
    '',
    zh
      ? '此表以目前站上已驗證的標準牌價計算，尚未套用 Prompt Caching 與 Batch 折扣，亦非個人實測帳單。'
      : 'This table uses the verified standard list prices on this site. Prompt Caching and Batch discounts are not applied. It is not a personal measured bill.',
    '',
    tr(head),
    `| ${head.map(() => '---').join(' | ')} |`,
  ];
  for (const s of STEP0_SCENARIOS) {
    const u = scenarioUsage(s);
    const before = listBill(beforeIn.price, beforeOut.price, s);
    const after = listBill(afterIn.price, afterOut.price, s);
    lines.push(tr([
      names[s.id],
      String(s.callsPerDay),
      s.inputPerCall.toLocaleString('en-US'),
      s.outputPerCall.toLocaleString('en-US'),
      millions(u.inputTokens),
      millions(u.outputTokens),
      pct(s.cacheShare),
      pct(s.batchShare),
      formatUsd(before),
      formatUsd(after),
      formatUsd(shownDelta(before, after)),
    ]));
  }
  const peerHead = [zh ? '情境' : 'Scenario', zh ? '調價前' : 'Before', zh ? '調價後' : 'After', ...peers.map((p) => p.label)];
  lines.push(
    '',
    zh
      ? '下一張表把同一用量放到其他已驗證的標準牌價上。gpt-6-luna 用已發布的短上下文列（輸入上限 272,000 token），250,000 落在這一列裡。deepseek-flash 用離峰列。Claude Sonnet 5.5 在這份資料裡只有一列。快取與 Batch 都未套用。欄位只標示牌價落到哪裡，不指出該買哪一個模型。'
      : 'The next table places the same usage on other verified standard rows. gpt-6-luna uses its published short-context row (up to 272,000 input tokens); 250,000 is inside that row. deepseek-flash uses the off-peak row. Claude Sonnet 5.5 has one published row in this data. Cache and batch are not applied. A column shows where the list price lands. It does not say which model to buy.',
    '',
    tr(peerHead),
    `| ${peerHead.map(() => '---').join(' | ')} |`,
  );
  for (const s of STEP0_SCENARIOS) {
    const before = listBill(beforeIn.price, beforeOut.price, s);
    const after = listBill(afterIn.price, afterOut.price, s);
    lines.push(tr([
      names[s.id],
      formatUsd(before),
      formatUsd(after),
      ...peers.map((p) => formatUsd(listBill(p.input, p.output, s))),
    ]));
  }
  lines.push(
    '',
    zh
      ? `撞牆列的 token 用量與寫程式列相同。同一用量的牌價，可與雷達上已驗證的個人月繳座位並排看（只作位置，不換算成 token）：${seatList}。團隊每席價格在 [團隊每席方案](/${lang}/radar/#radar-team)。`
      : `The wall row uses the same token counts as coding. The list price for that usage sits next to the published consumer monthly seats (position only, not converted into tokens): ${seatList}. Per-seat team prices are on the [per-seat team plans](/${lang}/radar/#radar-team).`,
  );
  return lines.join('\n');
}
