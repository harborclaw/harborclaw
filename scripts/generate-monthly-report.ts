// Zero-LLM monthly cost report. Arithmetic on verified rows only. Refuses to write inside the repo.
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calcText } from '../src/i18n/calc';
import { exact } from '../src/lib/locale-text';

const copy = (lang: 'en' | 'zh-tw', en: string, zhTw: string) => exact({ en, 'zh-tw': zhTw }, lang, 'monthly-report');
import { PRESETS, formatUsd, quoteCost, quoteNotes, workloadOf, type Quote, type QuoteModel } from '../src/lib/calc';
import { modelOptions } from '../src/lib/calc-data';
import { changes, formatPrice, plans, type Plan } from '../src/lib/data';
import { GEMINI_STEP_ID, shownDelta } from '../src/lib/scenarios';

const MONTH = /^\d{4}-\d{2}$/;
const BANNED = /IrisGo|AI Fund|Andrew Ng|吳恩達|Heimdall|\/Users\/|\/tmp\/|\bsk-|api_key|AKIA|password|you should|switch to|建議改買|建議切換|建議/i;

const insideRepo = (dir: string): boolean => {
  const rel = relative(resolve(process.cwd()), resolve(dir));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const opt = (id: string): QuoteModel => {
  const row = modelOptions().find((m) => m.id === id);
  if (!row) throw new Error(`missing model option ${id}`);
  return row;
};

const notesOf = (q: Quote, lang: 'en' | 'zh-tw'): string => quoteNotes(q).map((c) => calcText(lang).notes[c] ?? c).join(', ');

const seatRows = (rows: Plan[], lang: 'en' | 'zh-tw'): string => {
  const head = exact({
    en: ['Plan', 'Billing', 'Price per month', 'Verified', 'Source'],
    'zh-tw': ['方案', '計費', '每月價格', '驗證日', '來源'],
  }, lang, 'monthly seat head');
  const lines = [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`];
  for (const p of rows) {
    const billing = p.billing === 'annual'
      ? copy(lang, 'annual, shown per month', '年繳，表列為每月')
      : copy(lang, 'monthly', '月繳');
    lines.push(`| ${p.product} | ${billing} | ${formatPrice(p.price, p.currency)} | ${p.verified_at} | ${p.source_url} |`);
  }
  return lines.join('\n');
};

function render(lang: 'en' | 'zh-tw', month: string): string {
  const models = modelOptions();
  const names = calcText(lang).presetNames;
  const before = opt('google-gemini-3-8-flash-to-2026-12-31');
  const after = opt('google-gemini-3-8-flash-from-2027-01-01');
  const change = changes().find((c) => c.id === GEMINI_STEP_ID);
  if (!change?.effective_date || change.previous_price == null) throw new Error(`missing change ${GEMINI_STEP_ID}`);
  const consumer = plans().filter((p) => p.segment === 'consumer' && p.currency === 'USD');
  const team = plans().filter((p) => p.segment === 'team' && p.currency === 'USD');
  const lines: string[] = [
    copy(lang, `# Americano cross-model cost report ${month}`, `# Americano 跨模型成本月報 ${month}`),
    '',
    copy(lang,
      'This report is arithmetic on verified list prices. It is not a personal measured bill, and it does not convert a multiplier in a plan name into tokens.',
      '這份月報是已驗證牌價上的算術。它不是個人實測帳單，也不把方案名稱裡的倍數換算成 token。'),
    '',
    copy(lang, 'Row order follows the dataset. It does not rank a model to buy.', '列的順序依資料集，不表示該買哪一個模型。'),
    '',
    copy(lang, '## Six scenarios: list and effective', '## 六個情境：牌價與有效月費'),
    '',
    copy(lang,
      'List is the standard price for the tier the call lands on. Effective applies a verified cache-read price and a verified Batch price when that share is above zero. Cache write is not in the bill: these scenarios set no write volume. Where a price is absent, the cell says Not listed and that part stays at list.',
      '牌價是該次呼叫所落區間的標準價。有效月費只在比例大於零、且有已驗證價格時套用快取讀取與 Batch。這些情境沒有快取寫入量，所以不計快取寫入。沒有價格的欄位標成未記載，該部分維持牌價。'),
  ];
  for (const preset of PRESETS) {
    const w = workloadOf(preset);
    lines.push('', `### ${names[preset.id]}`, '', copy(lang,
      `${preset.callsPerDay} calls/day, ${preset.inputPerCall.toLocaleString('en-US')} input and ${preset.outputPerCall.toLocaleString('en-US')} output per call, 30 days, cache read ${Math.round(preset.cacheHitRatio * 100)}%, Batch ${Math.round(preset.batchShare * 100)}%.`,
      `每天 ${preset.callsPerDay} 次，每次輸入 ${preset.inputPerCall.toLocaleString('en-US')}、輸出 ${preset.outputPerCall.toLocaleString('en-US')}，30 天，快取讀取 ${Math.round(preset.cacheHitRatio * 100)}%，Batch ${Math.round(preset.batchShare * 100)}%。`));
    if (preset.id === 'wall') {
      lines.push('', copy(lang,
        'This row uses the same token counts as coding. Published consumer monthly seats are a position only. They are not converted into tokens.',
        '這一列的 token 用量與寫程式相同。已公開的個人月繳座位只作位置，不換算成 token。'));
    }
    const head = exact({
      en: ['Model', 'List', 'Effective', 'Applied and not listed'],
      'zh-tw': ['模型', '牌價', '有效月費', '套用與未記載'],
    }, lang, 'monthly model head');
    lines.push('', `| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`);
    for (const m of models) {
      const q = quoteCost(m, w);
      lines.push(`| ${m.label} | ${formatUsd(q.listUsd)} | ${formatUsd(q.effectiveUsd)} | ${notesOf(q, lang)} |`);
    }
  }
  lines.push(
    '',
    copy(lang, '## Subscription seats', '## 訂閱座位'),
    '',
    copy(lang, 'Usage caps are not published. This is not a break-even. A multiplier in a plan name is not converted into tokens.', '上限未公開，這不是損益兩平。方案名稱裡的倍數沒有換算成 token。'),
    '',
    copy(lang, '### Consumer plans', '### 個人方案'),
    '',
    seatRows(consumer, lang),
    '',
    copy(lang, '### Per-seat team plans', '### 團隊每席'),
    '',
    copy(lang, 'Each row is the price of one seat. These rows stay out of the personal monthly comparison.', '每一列是一席的價格，不放進個人月繳的對照。'),
    '',
    seatRows(team, lang),
    '',
    copy(lang, '## Price step already in this dataset', '## 本月資料裡的調價'),
    '',
    copy(lang,
      `Change ${change.id}: ${change.vendor} ${change.model} standard list price steps from ${formatPrice(change.previous_price ?? 0, change.currency)} to ${formatPrice(change.price, change.currency)} per 1M input tokens on ${change.effective_date}. The table places the six scenarios on the before and after windows.`,
      `變動 ${change.id}：${change.vendor} ${change.model} 的標準牌價在 ${change.effective_date} 從 ${formatPrice(change.previous_price ?? 0, change.currency)} 調到 ${formatPrice(change.price, change.currency)}（每百萬輸入 token）。下表把六個情境套到調價前與調價後兩個窗口。`),
    '',
  );
  const stepHead = exact({
    en: ['Scenario', 'List before', 'Effective before', 'List after', 'Effective after', 'List increase'],
    'zh-tw': ['情境', '調價前牌價', '調價前有效月費', '調價後牌價', '調價後有效月費', '牌價月增'],
  }, lang, 'monthly step head');
  lines.push(`| ${stepHead.join(' | ')} |`, `| ${stepHead.map(() => '---').join(' | ')} |`);
  for (const preset of PRESETS) {
    const w = workloadOf(preset);
    const b = quoteCost(before, w);
    const a = quoteCost(after, w);
    lines.push(`| ${names[preset.id]} | ${formatUsd(b.listUsd)} | ${formatUsd(b.effectiveUsd)} (${notesOf(b, lang)}) | ${formatUsd(a.listUsd)} | ${formatUsd(a.effectiveUsd)} (${notesOf(a, lang)}) | ${formatUsd(shownDelta(b.listUsd, a.listUsd))} |`);
  }
  lines.push(
    '',
    copy(lang, '## Sources and verification dates', '## 來源與驗證日'),
    '',
    copy(lang,
      'Price rows come from the public dataset (CC BY 4.0): https://harborclaw.ai/data/v1/api-pricing.json and https://harborclaw.ai/data/v1/plans.json.',
      '價格列來自公開資料集（CC BY 4.0）：https://harborclaw.ai/data/v1/api-pricing.json 與 https://harborclaw.ai/data/v1/plans.json 。'),
    '',
  );
  const seen = new Set<string>();
  for (const m of models) {
    const key = `${m.label}|${m.source}|${m.verifiedAt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(`- ${m.label}: ${m.verifiedAt}, ${m.source}`);
  }
  lines.push(
    '',
    copy(lang, '## Licence', '## 授權'),
    '',
    copy(lang,
      'This file is for one person, for personal, non-commercial use, on that person\'s own devices. Do not share, redistribute, or resell it. The figures are arithmetic on published list prices. They are not a measured bill. They are not investment, financial, legal, or other professional advice. Terms: https://harborclaw.ai/en/terms/',
      '本檔供一個人、非商業、在自己的裝置上使用。不要分享、散布或轉售。數字是已公開牌價的算術。這不是實測帳單。這不是投資、財務、法律或其他專業意見。條款：https://harborclaw.ai/zh-tw/terms/'),
    '',
  );
  return lines.join('\n');
}

function main(): void {
  const outDir = arg('--out-dir');
  const month = arg('--month');
  if (!outDir || !month || !MONTH.test(month)) {
    console.error('usage: tsx scripts/generate-monthly-report.ts --out-dir <dir-outside-repo> --month YYYY-MM');
    process.exit(1);
  }
  if (insideRepo(outDir)) {
    console.error('refusing to write the monthly report inside the repo');
    process.exit(1);
  }
  const en = render('en', month);
  const zh = render('zh-tw', month);
  for (const text of [en, zh]) {
    if (BANNED.test(text)) {
      console.error('refusing to write a report that matches a banned pattern');
      process.exit(1);
    }
  }
  mkdirSync(outDir, { recursive: true });
  const enPath = join(outDir, `americano-monthly-cost-report-${month}-en.md`);
  const zhPath = join(outDir, `americano-monthly-cost-report-${month}-zh-tw.md`);
  writeFileSync(enPath, en);
  writeFileSync(zhPath, zh);
  console.log(`wrote ${en.length} bytes ${enPath}`);
  console.log(`wrote ${zh.length} bytes ${zhPath}`);
}

const invoked = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (invoked) main();
