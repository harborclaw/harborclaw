import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locale } from '../config/site';

export interface CoffeeTierData {
  id: string;
  price_monthly: number;
  price_annual: number;
  coffee_pass: { paid_cups: number; free_cups: number; months: number };
  checkout: { monthly: string; annual: string };
  polar_product_id: { monthly: string | null; annual: string | null };
}
export const coffeeTiers = (): CoffeeTierData[] =>
  (JSON.parse(readFileSync(join(process.cwd(), 'data', 'coffee.json'), 'utf8')) as { tiers: CoffeeTierData[] }).tiers;

export const usd = (n: number): string => `US$${n}`;

type L = { en: string; 'zh-tw': string };
const pick = (o: L, lang: Locale): string => (lang === 'zh-tw' ? o['zh-tw'] : o.en);

/** Final copy from Orpheus (tiers, note). Only the "proposed / TBD" wording was removed once the prices were locked. */
const COPY = {
  brand: { en: 'HarborClaw', 'zh-tw': 'HarborClaw' },
  title: { en: 'Pick your cup size.', 'zh-tw': '挑一個你的杯型。' },
  sub: { en: 'Three plans, one rule: every cup tells you exactly what is inside. Bigger cup, bigger plan.', 'zh-tw': '三種方案，一個原則：每個杯子裡裝了什麼，一眼就看懂。杯子越大，方案內容越多。' },
  kicker: { en: 'Plans · choose a cup', 'zh-tw': '方案 · 選一個杯型' },
  monthly: { en: 'Monthly', 'zh-tw': '每月' },
  annual: { en: 'Annual', 'zh-tw': '每年' },
  billing: { en: 'Billing', 'zh-tw': '計費週期' },
  perMo: { en: '/mo', 'zh-tw': '/月' },
  perYear: { en: '/yr', 'zh-tw': '/年' },
  passTitle: { en: '10-cup Coffee Pass · 12 months', 'zh-tw': '10 杯咖啡卡 · 12 個月' },
  passSub: { en: 'Pay for 10 cups, drink for 12 months.', 'zh-tw': '買 10 杯的價錢，喝滿 12 個月。' },
  passFree: { en: '2 on the house', 'zh-tw': '贈 2 杯' },
  passAria: { en: '10 cups plus 2 free cups', 'zh-tw': '10 杯，另贈 2 杯' },
  passNote: { en: 'Annual is a 10-cup Coffee Pass: pay for 10 months, get 12.', 'zh-tw': '年繳是「10 杯咖啡卡」：付 10 個月的錢，用滿 12 個月。' },
  whatsIn: { en: 'What is in this cup', 'zh-tw': '這一杯裡有什麼' },
  selected: { en: 'Selected', 'zh-tw': '已選擇' },
  yourCup: { en: 'Your cup', 'zh-tw': '你的杯型' },
  checkout: { en: 'Continue to checkout', 'zh-tw': '前往結帳' },
  roastScale: { en: 'Roast scale: light to dark', 'zh-tw': '烘焙度：淺焙到深焙' },
  roast1: { en: 'Light roast', 'zh-tw': '淺焙' },
  roast2: { en: 'Medium roast', 'zh-tw': '中焙' },
  roast3: { en: 'Dark roast', 'zh-tw': '深焙' },
  note: { en: 'Prices on the cups are monthly. Annual billing is separate.', 'zh-tw': '杯子上的價格是月繳。年繳另計。' },
  delivery: { en: 'Delivery: the repo invite comes through Polar\'s GitHub repository access benefit. Files are Polar file downloads, available in the Polar customer portal after purchase.', 'zh-tw': '交付方式：repo 邀請透過 Polar 的 GitHub repository access 權益發送。檔案是 Polar 的檔案下載權益，購買後在 Polar 客戶入口下載。' },
  legalLead: { en: 'By continuing to checkout you agree to the', 'zh-tw': '前往結帳即表示你同意' },
  legalAnd: { en: 'and', 'zh-tw': '與' },
  pageTitle: { en: 'Coffee', 'zh-tw': '咖啡' },
  pageDescription: { en: 'Three cup sizes, one rule: every cup tells you exactly what is inside.', 'zh-tw': '三種杯型，一個原則：每個杯子裡裝了什麼，一眼就看懂。' },
} satisfies Record<string, L>;

interface TierCopy { name: L; nameEn: string; size: L; roast: 'roast1' | 'roast2' | 'roast3'; tag: L; features: L[] }
const TIERS: Record<string, TierCopy> = {
  drip: { name: { en: 'Drip', 'zh-tw': '滴濾 Drip' }, nameEn: 'Drip', size: { en: 'Small', 'zh-tw': '小杯' }, roast: 'roast1',
    tag: { en: 'The house cup.', 'zh-tw': '店裡的固定杯。' },
    features: [{ en: 'Read access to the private GitHub repo harborclaw/harborclaw-pro with the Pro template pack, updated every month. The invite comes through Polar.', 'zh-tw': '私有 GitHub repo harborclaw/harborclaw-pro 的讀取權，裡面是 Pro 模板包，每月更新。邀請透過 Polar 發送。' }] },
  americano: { name: { en: 'Americano', 'zh-tw': '美式 Americano' }, nameEn: 'Americano', size: { en: 'Medium', 'zh-tw': '中杯' }, roast: 'roast2',
    tag: { en: 'A longer pull.', 'zh-tw': '多萃一輪。' },
    features: [
      { en: 'Everything in Drip.', 'zh-tw': '含滴濾的全部。' },
      { en: 'A monthly cross-model cost report in PDF and Markdown, downloaded from the Polar customer portal.', 'zh-tw': '每月一份跨模型成本實測，PDF 和 Markdown 都有，從 Polar 客戶入口下載。' },
      { en: 'New exec role cards before they are released on the open site, delivered as a Polar file download, the same way as the monthly report.', 'zh-tw': '新的高管 AI 崗位卡，公開頁上架前先給，和每月報告一樣以 Polar 檔案下載提供。' }] },
  pourover: { name: { en: 'Pour Over', 'zh-tw': '手沖 Pour Over' }, nameEn: 'Pour Over', size: { en: 'Large', 'zh-tw': '大杯' }, roast: 'roast3',
    tag: { en: 'You taste the difference.', 'zh-tw': '你喝得出差別。' },
    features: [
      { en: 'Everything in Americano.', 'zh-tw': '含美式的全部。' },
      { en: 'A license key for team and commercial use.', 'zh-tw': '團隊與商用的 License Key。' },
      { en: 'The full set of Workflow JSON files, downloaded from the Polar customer portal.', 'zh-tw': '整套 Workflow JSON，從 Polar 客戶入口下載。' }] },
};

export interface CoffeeView {
  t: (k: keyof typeof COPY) => string;
  tiers: { data: CoffeeTierData; name: string; nameEn: string; size: string; roast: string; tag: string; features: string[] }[];
}

export function coffeeView(lang: Locale): CoffeeView {
  return {
    t: (k) => pick(COPY[k], lang),
    tiers: coffeeTiers().map((data) => {
      const c = TIERS[data.id];
      if (!c) throw new Error(`no copy for tier ${data.id}`);
      return { data, name: pick(c.name, lang), nameEn: c.nameEn, size: pick(c.size, lang), roast: pick(COPY[c.roast], lang), tag: pick(c.tag, lang), features: c.features.map((f) => pick(f, lang)) };
    }),
  };
}

export const coffeeTitle = (lang: Locale) => pick(COPY.pageTitle, lang);
export const coffeeDescription = (lang: Locale) => pick(COPY.pageDescription, lang);

export function coffeeMarkdown(lang: Locale): string {
  const v = coffeeView(lang);
  const lines = [`${v.t('title')} ${v.t('sub')}`, ''];
  for (const t of v.tiers) {
    lines.push(`## ${t.name} (${t.size})`, '', `${t.tag}`, '',
      `- ${usd(t.data.price_monthly)}${v.t('perMo')}`,
      `- ${v.t('passTitle')}: ${usd(t.data.price_annual)}${v.t('perYear')} (${v.t('passSub')} ${v.t('passFree')})`, '',
      `${v.t('whatsIn')}:`, '', ...t.features.map((f) => `- ${f}`), '');
  }
  lines.push(v.t('note'), '', v.t('passNote'), '', v.t('delivery'));
  return lines.join('\n');
}
