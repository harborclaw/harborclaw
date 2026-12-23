import { enabledLocales, type Locale } from '../config/site';
import { assertSameKeys } from '../lib/locale-text';

export interface UiStrings {
  skip: string;
  nav: { home: string; cases: string; radar: string; changes: string; calculator: string; roles: string; insights: string; coffee: string; about: string };
  insights: { listDescription: string; takeaways: string; readFull: string; source: string; published: string; updated: string; empty: string };
  footer: { terms: string; privacy: string; refund: string; license: string; source: string; markdown: string };
  lang: string;
  radar: { api: string; plans: string; vendor: string; model: string; product: string; price: string; unit: string; tier: string; verified: string; source: string; billing: string; noData: string };
  units: Record<string, string>;
  billing: Record<string, string>;
  changes: { empty: string; effective: string; previous: string; feed: string; back: string };
  calc: { model: string; inputTokens: string; outputTokens: string; cost: string; note: string; needsJs: string };
  site: { tagline: string };
}

export const UI: Partial<Record<Locale, UiStrings>> & { en: UiStrings } = {
  en: {
    skip: 'Skip to content',
    nav: { home: 'Home', cases: 'Cases', radar: 'Radar', changes: 'Changes', calculator: 'Calculator', roles: 'Roles', insights: 'Notes', coffee: 'Coffee', about: 'About' },
    footer: { terms: 'Terms', privacy: 'Privacy', refund: 'Refund', license: 'Data: CC BY 4.0', source: 'Source on GitHub', markdown: 'Markdown version' },
    insights: { listDescription: "Short takeaways from Lman's longer articles. Each card links to the full article.", takeaways: 'Takeaways', readFull: 'Read the full article on lmanchu.github.io', source: 'Source', published: 'Published', updated: 'Updated', empty: 'No cards yet.' },
    lang: 'Language',
    radar: { api: 'API prices', plans: 'Consumer plans', vendor: 'Vendor', model: 'Model', product: 'Plan', price: 'Price', unit: 'Unit', tier: 'Tier / condition', verified: 'Verified', source: 'Source', billing: 'Billing', noData: 'No data yet.' },
    units: { per_1m_input_tokens: 'per 1M input tokens', per_1m_output_tokens: 'per 1M output tokens', per_1m_cached_input_tokens: 'per 1M cached input tokens', month: 'per month', year: 'per year' },
    billing: { monthly: 'monthly', annual: 'annual (per-month equivalent)' },
    changes: { empty: 'No changes recorded yet.', effective: 'Effective', previous: 'Previous price', feed: 'Atom feed', back: 'All changes' },
    calc: { model: 'Model', inputTokens: 'Input tokens per month', outputTokens: 'Output tokens per month', cost: 'Estimated cost per month', note: 'Uses list prices from the radar data; no caching, batch or tier discounts.', needsJs: 'This calculator needs JavaScript. The prices it uses are in the table on the Radar page.' },
    site: { tagline: 'Agent builds, taken apart: what it costs, where it breaks, what to copy.' },
  },
  'zh-tw': {
    skip: '跳到主要內容',
    nav: { home: '首頁', cases: '拆解', radar: '雷達', changes: '變動紀錄', calculator: '計算機', roles: '角色', insights: '觀點', coffee: '咖啡', about: '關於' },
    footer: { terms: '服務條款', privacy: '隱私權政策', refund: '退款政策', license: '資料授權：CC BY 4.0', source: 'GitHub 原始碼', markdown: 'Markdown 版本' },
    insights: { listDescription: '朱宜振長文的重點摘要。每張卡片都連到完整文章。', takeaways: '三個重點', readFull: '到 lmanchu.github.io 閱讀完整文章', source: '來源', published: '發表', updated: '更新', empty: '目前還沒有卡片。' },
    lang: '語言',
    radar: { api: 'API 價格', plans: '個人訂閱方案', vendor: '廠商', model: '模型', product: '方案', price: '價格', unit: '單位', tier: '級距／條件', verified: '驗證日期', source: '來源', billing: '計費方式', noData: '目前還沒有資料。' },
    units: { per_1m_input_tokens: '每百萬輸入 token', per_1m_output_tokens: '每百萬輸出 token', per_1m_cached_input_tokens: '每百萬快取輸入 token', month: '每月', year: '每年' },
    billing: { monthly: '月繳', annual: '年繳（換算每月）' },
    changes: { empty: '目前還沒有變動紀錄。', effective: '生效日', previous: '原價格', feed: 'Atom 訂閱', back: '所有變動' },
    calc: { model: '模型', inputTokens: '每月輸入 token 數', outputTokens: '每月輸出 token 數', cost: '預估每月費用', note: '使用雷達資料中的公開牌價，不含快取、批次或級距折扣。', needsJs: '這個計算機需要 JavaScript。它使用的價格列在雷達頁的表格裡。' },
    site: { tagline: '拆開真實的 AI agent：花多少錢、會在哪裡壞、哪些可以直接拿來用。' },
  },
  ja: {
    skip: '本文へ進む',
    nav: { home: 'ホーム', cases: '分解', radar: 'レーダー', changes: '変更履歴', calculator: '計算機', roles: '役割', insights: 'ノート', coffee: 'コーヒー', about: '概要' },
    footer: { terms: '利用規約', privacy: 'プライバシー', refund: '返金ポリシー', license: 'データ: CC BY 4.0', source: 'GitHub のソース', markdown: 'Markdown 版' },
    insights: { listDescription: 'Lman の長い記事から抜き出した要点です。各カードは全文へリンクします。', takeaways: '要点', readFull: '全文は lmanchu.github.io で読む', source: '出典', published: '公開', updated: '更新', empty: 'まだカードはありません。' },
    lang: '言語',
    radar: { api: 'API 価格', plans: '個人プラン', vendor: 'ベンダー', model: 'モデル', product: 'プラン', price: '価格', unit: '単位', tier: '段階 / 条件', verified: '検証日', source: '出典', billing: '課金', noData: 'まだデータがありません。' },
    units: { per_1m_input_tokens: '入力100万トークンあたり', per_1m_output_tokens: '出力100万トークンあたり', per_1m_cached_input_tokens: 'キャッシュ入力100万トークンあたり', month: '月額', year: '年額' },
    billing: { monthly: '月額', annual: '年額（月あたり換算）' },
    changes: { empty: 'まだ変更の記録はありません。', effective: '適用日', previous: '以前の価格', feed: 'Atom フィード', back: 'すべての変更' },
    calc: { model: 'モデル', inputTokens: '月間の入力トークン', outputTokens: '月間の出力トークン', cost: '月額の見積もり', note: 'レーダーのリスト価格を使います。キャッシュ、バッチ、段階割引は含みません。', needsJs: 'この計算機には JavaScript が必要です。使う価格はレーダーの表にあります。' },
    site: { tagline: 'エージェントの作りを分解する。いくらかかるか、どこで壊れるか、何を持って帰れるか。' },
  },
};

/** Enabled locales have no English fallback. A missing catalog or a missing key throws. */
export function ui(lang: Locale): UiStrings {
  const catalog = UI[lang];
  if (!catalog) throw new Error(`ui catalog missing for locale ${lang}`);
  assertSameKeys(UI.en, catalog, `ui.${lang}`);
  return catalog;
}

export function assertEnabledUiCatalogs(): void {
  for (const lang of enabledLocales) ui(lang);
}
